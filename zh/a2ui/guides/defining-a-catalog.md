# 如何定义组件目录

> 创建一个最小的 catalog.json 文件，在你的智能体上加载它，在你的客户端应用上注册匹配的 UI 部件，并探索高级组件目录功能。

规范 URL：https://a2ui.org/guides/defining-a-catalog/

通过编写一个 `catalog.json` 模式文件、在你的智能体上加载它，并在你的客户端应用上以相同的 `catalogId` 注册匹配的 UI 部件，来定义一个自定义 A2UI 组件目录。

## 何时需要 catalog.json 文件

如果你的智能体和客户端共享相同的语言和代码仓库，你可以直接在代码中定义组件模式，如 [组件目录](/concepts/catalogs/#registering-a-catalog-in-a-renderer) 所示。当你的后端智能体和客户端应用使用不同语言时（例如，一个 Python 智能体服务于 Flutter、React、SwiftUI 或 Jetpack Compose 应用），或者当你为其他团队发布可复用的组件目录时，请编写一个独立的 `catalog.json` 文件。

在 A2UI v1.0 中，你的组件目录与内置的 [基础组件目录](/specification/v1.0-basic-catalog-implementation-guide/#basic_catalog.json) 协同工作，因此你可以保留标准布局部件（`Column`、`Row`、`Text`、`Button`），只定义你应用独有的自定义部件。有关运行时组件目录协商的工作方式，请参阅 [组件目录](/concepts/catalogs/)。

> **注意**
  实验性的 [Google Maps Platform Agentic UI 工具包](https://developers.google.com/maps/ai/agentic-ui-toolkit) 遵循此模式。它的 [`maps_catalog_extension.json`](https://github.com/googlemaps/a2ui/blob/main/agent/python_agent/shared/schema/maps_catalog_extension.json) 定义了 `GoogleMap` 和 `PlaceDetailsCompact` 组件，其 Web 客户端 [注册它们](https://github.com/googlemaps/a2ui/blob/main/client/web/src/lit/catalog.ts)，与基础组件目录的组件和函数一起置于同一个 `catalogId` 下。

## 步骤 1：创建一个最小的 catalog.json

创建一个名为 `status_catalog.json` 的文件，定义一个包含两个属性的 `StatusBadge` 组件：一个可绑定的 `label` 字符串和一个 `status` 色调。

#### v1.0



```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://example.com/catalogs/status/v1/catalog.json",
  "catalogId": "https://example.com/catalogs/status/v1/catalog.json",
  "protocolVersion": "1.0",
  "title": "Status Catalog",
  "components": {
    "StatusBadge": {
      "type": "object",
      "description": "Displays a short status pill.",
      "properties": {
        "component": {"const": "StatusBadge"},
        "label": {"$ref": "common_types.json#/$defs/DynamicString"},
        "status": {
          "type": "string",
          "enum": ["info", "success", "warning"]
        }
      },
      "required": ["component", "label", "status"]
    }
  },
  "$defs": {
    "anyComponent": {
      "oneOf": [{"$ref": "#/components/StatusBadge"}],
      "discriminator": {"propertyName": "component"}
    },
    "anyFunction": {"not": {}}
  }
}
```



#### v0.9.1



```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://example.com/catalogs/status/v0_9/catalog.json",
  "catalogId": "https://example.com/catalogs/status/v0_9/catalog.json",
  "title": "Status Catalog",
  "components": {
    "StatusBadge": {
      "type": "object",
      "allOf": [
        {
          "$ref": "https://a2ui.org/specification/v0_9/common_types.json#/$defs/ComponentCommon"
        },
        {
          "type": "object",
          "description": "Displays a short status pill.",
          "properties": {
            "component": {"const": "StatusBadge"},
            "label": {
              "$ref": "https://a2ui.org/specification/v0_9/common_types.json#/$defs/DynamicString"
            },
            "status": {
              "type": "string",
              "enum": ["info", "success", "warning"]
            }
          },
          "required": ["component", "label", "status"]
        }
      ],
      "unevaluatedProperties": false
    }
  },
  "$defs": {
    "anyComponent": {
      "oneOf": [{"$ref": "#/components/StatusBadge"}],
      "discriminator": {"propertyName": "component"}
    },
    "anyFunction": {"not": {}}
  }
}
```



| 字段             | 用途                                                                                                                                                                                                                                                                                                                               |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `catalogId`       | 智能体和客户端渲染器共享的唯一 URI。在进行破坏性变更时，对 URI 路径进行版本化（`v1/`、`v2/`）。                                                                                                                                                                                                                 |
| `protocolVersion` | 传输版本（`"1.0"`，不带前导 `v`），根据 [`catalog_definition.json`](/specification/v1.0/schemas/#catalog_definition.json) 进行校验。在 v0.9.1 独立文件中省略。                                                                                                                                           |
| `components`      | 组件模式的映射。引用 `DynamicString` 可使 `label` 接受字面文本或数据模型绑定（v1.0 中为 `{"@path": "/statusText"}`；v0.9.1 中为 `{"path": "/statusText"}`）。在 v0.9.1 中，组件还会组合 [`ComponentCommon`](/specification/v0.9.1/schemas/#common_types.json/$defs/ComponentCommon)。 |
| `$defs`           | 声明 `anyComponent`（所有组件的联合）和 `anyFunction`（当组件目录未定义自定义函数时为 `{"not": {}}`）。                                                                                                                                                                                                     |

## 步骤 2：在你的智能体上加载组件目录

使用 `Catalog.fromJson`（Python 中为 `Catalog.from_json`）加载 `status_catalog.json`，并将其与基础组件目录一起传递给 `A2uiGenerator`。`A2uiGenerator` 会自动将你的组件模式包含在 LLM 提示中，并根据它校验生成的消息。

#### TypeScript



```typescript
import {readFileSync} from 'node:fs';

import {A2uiGenerator, CatalogConfig, ExpressFormatFactory} from '@a2ui/agent';
import {Catalog} from '@a2ui/web_core';
import {basicCatalog} from '@a2ui/web_core/v1_0';

const statusCatalog = Catalog.fromJson(JSON.parse(readFileSync('./status_catalog.json', 'utf8')));

export const generator = new A2uiGenerator(
  [new CatalogConfig(basicCatalog), new CatalogConfig(statusCatalog)],
  undefined,
  new ExpressFormatFactory(),
);
```



#### Python



```python
import json
from pathlib import Path

from a2ui.core import Catalog
from a2ui.core.basic_catalog import BasicCatalog
from a2ui.inference_formats import ExpressFormatFactory
from a2ui.processor import A2uiGenerator, CatalogConfig

status_catalog = Catalog.from_json(
    json.loads(Path("./status_catalog.json").read_text(encoding="utf-8"))
)

generator = A2uiGenerator(
    catalogs=[
        CatalogConfig(catalog=BasicCatalog("1.0")),
        CatalogConfig(catalog=status_catalog),
    ],
    inference_format_factory=ExpressFormatFactory(),
)
```



#### Dart



```dart
import 'dart:convert';
import 'dart:io';

import 'package:a2ui_agent/a2ui_agent.dart';
import 'package:a2ui_core/a2ui_core.dart';

final CatalogApi statusCatalog = Catalog.fromJson(
  jsonDecode(File('./status_catalog.json').readAsStringSync())
      as Map<String, Object?>,
);

final generator = A2uiGenerator(
  catalogs: [
    CatalogConfig(BasicCatalog.v1_0()),
    CatalogConfig(statusCatalog),
  ],
  inferenceFormatFactory: const ExpressFormatFactory(),
);
```



Swift（`A2UISwiftCore` 和 `A2UISwiftUI`）和 Kotlin（`androidx.a2ui` 和 `androidx.a2ui.compose`）是客户端渲染器 SDK，不包含服务端智能体生成器；有关完整的后端设置，请参阅 [如何将 A2UI 集成到智能体中](/guides/agent-integration/)。

## 步骤 3：在你的客户端上注册部件

在你的 UI 框架中实现 `StatusBadge`，将其包装在一个具有相同 `catalogId`（`https://example.com/catalogs/status/v1/catalog.json`）的 `Catalog` 中，并在 `MessageProcessor`（Angular 中为 `provideA2UI`）中与基础组件目录一起注册它。一旦这个最小部件能够端到端工作，请参阅 [子插槽和布局约束](#child-slots-and-layout-constraints)，了解嵌套子插槽和交互操作如何映射到部件代码。

#### Flutter



```dart
import 'package:a2ui_core/a2ui_core.dart';
import 'package:a2ui_flutter/a2ui_flutter.dart';
import 'package:a2ui_flutter/basic_catalog.dart';
import 'package:flutter/material.dart';
import 'package:json_schema_builder/json_schema_builder.dart';

final statusBadge = ComponentImplementation(
  name: 'StatusBadge',
  schema: Schema.object(
    properties: {
      'component': Schema.string(enumValues: ['StatusBadge']),
      'label': CommonSchemasV1.dynamicString,
      'status': Schema.string(enumValues: ['info', 'success', 'warning']),
    },
    required: ['component', 'label', 'status'],
  ),
  builder: (context, node, props, buildChild) {
    final String label = props.string('label') ?? '';
    final String status = props.string('status') ?? 'info';
    return Chip(label: Text('$status: $label'));
  },
);

final statusCatalog = Catalog<ComponentImplementation, FunctionImplementation>(
  id: 'https://example.com/catalogs/status/v1/catalog.json',
  protocolVersion: A2uiProtocolVersion.v1_0,
  components: [statusBadge],
);

final processor = MessageProcessor(catalogs: [basicCatalog(), statusCatalog]);
```



#### React



```tsx
import {z} from 'zod';

import {createComponentImplementation, type ReactCatalogComponent} from '@a2ui/react';
import {Catalog, DynamicStringSchema, MessageProcessor, basicCatalog} from '@a2ui/web_core/v1_0';

const StatusBadge = createComponentImplementation(
  {
    name: 'StatusBadge',
    schema: z.object({
      label: DynamicStringSchema,
      status: z.enum(['info', 'success', 'warning']),
    }),
  },
  ({props}) => <span className={`badge badge-${props.status}`}>{String(props.label ?? '')}</span>,
);

export const statusCatalog = new Catalog(
  'https://example.com/catalogs/status/v1/catalog.json',
  '1.0',
  [StatusBadge],
);

export const processor = new MessageProcessor<ReactCatalogComponent>([basicCatalog, statusCatalog]);
```



#### Lit



```typescript
import {html} from 'lit';
import {customElement} from 'lit/decorators.js';
import {z} from 'zod';

import {A2uiLitElement, type LitComponentApi} from '@a2ui/lit';
import {Catalog, DynamicStringSchema, MessageProcessor, basicCatalog} from '@a2ui/web_core/v1_0';

const StatusBadgeApi = {
  name: 'StatusBadge',
  schema: z.object({
    label: DynamicStringSchema,
    status: z.enum(['info', 'success', 'warning']),
  }),
};

@customElement('app-status-badge')
export class StatusBadgeElement extends A2uiLitElement<typeof StatusBadgeApi> {
  static readonly tagName = 'app-status-badge';
  protected override readonly api = StatusBadgeApi;

  override render() {
    const {label, status} = this.controller.props;
    return html`<span class="badge badge-${status}">${label ?? ''}</span>`;
  }
}

export const statusCatalog = new Catalog(
  'https://example.com/catalogs/status/v1/catalog.json',
  '1.0',
  [
    {
      ...StatusBadgeApi,
      tagName: StatusBadgeElement.tagName,
      element: StatusBadgeElement,
    } satisfies LitComponentApi,
  ],
);

export const processor = new MessageProcessor<LitComponentApi>([basicCatalog, statusCatalog]);
```



#### Angular



```typescript
import {ChangeDetectionStrategy, Component, computed} from '@angular/core';
import {bootstrapApplication} from '@angular/platform-browser';
import {z} from 'zod';

import {
  AngularCatalog,
  BasicCatalog,
  CatalogComponent,
  createComponentImplementation,
  provideA2UI,
} from '@a2ui/angular';
import {type ComponentApi} from '@a2ui/web_core';
import {DynamicStringSchema} from '@a2ui/web_core/v1_0';

const StatusBadgeApi = {
  name: 'StatusBadge',
  schema: z.object({
    label: DynamicStringSchema,
    status: z.enum(['info', 'success', 'warning']),
  }),
} satisfies ComponentApi;

@Component({
  selector: 'app-status-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span [class]="'badge badge-' + status()">{{ label() }}</span>`,
})
export class StatusBadgeComponent extends CatalogComponent<typeof StatusBadgeApi> {
  readonly label = computed(() => {
    const value = this.props().label?.value();
    return typeof value === 'string' ? value : '';
  });
  readonly status = computed(() => this.props().status?.value() ?? 'info');
}

export const statusCatalog = new AngularCatalog(
  'https://example.com/catalogs/status/v1/catalog.json',
  '1.0',
  [createComponentImplementation(StatusBadgeApi, StatusBadgeComponent)],
);

bootstrapApplication(AppComponent, {
  providers: [provideA2UI({catalogs: [new BasicCatalog(), statusCatalog]})],
});
```



#### SwiftUI



```swift
import A2UICore
import A2UISwiftUI
import BasicCatalogSwiftUI
import JSONSchema
import SwiftUI

let statusBadgeSchema = try! Schema(
  instance: """
    {
      "type": "object",
      "properties": {
        "component": { "const": "StatusBadge" },
        "label": { "$ref": "#/$defs/DynamicString" },
        "status": { "type": "string", "enum": ["info", "success", "warning"] }
      },
      "required": ["component", "label", "status"],
      "$defs": { "DynamicString": { "type": ["string", "object"] } }
    }
    """
)

@MainActor
let statusBadge = ComponentImplementation(
  api: AnyComponentAPI(name: "StatusBadge", schema: statusBadgeSchema)
) { node in
  let status = node.string(for: "status") ?? "info"
  let label = node.string(for: "label") ?? ""
  return Text("\(status.uppercased()): \(label)").font(.caption).bold()
}

@MainActor
let statusCatalog = Catalog(
  id: "https://example.com/catalogs/status/v1/catalog.json",
  protocolVersion: .v10,
  components: [statusBadge]
)

@MainActor
let processor = MessageProcessor(
  catalogs: [
    BasicCatalogImplementation.makeCatalog(version: .v10),
    statusCatalog,
  ]
)
```



#### Jetpack Compose



```kotlin
import android.content.Context

import androidx.a2ui.compose.runtime.A2uiComponentProperties
import androidx.a2ui.compose.runtime.A2uiComponentScope
import androidx.a2ui.compose.runtime.A2uiMessageProcessor
import androidx.a2ui.compose.runtime.A2uiProperty
import androidx.a2ui.compose.ui.A2uiCatalog
import androidx.a2ui.compose.ui.A2uiComponent
import androidx.a2ui.compose.ui.catalog.A2uiBasicCatalogV1
import androidx.a2ui.model.processor.A2uiMessageProcessor
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.a2ui.catalog.MaterialA2uiBasicCatalogV1Defaults
import androidx.compose.material3.a2ui.catalog.materialA2uiBasicCatalogV1
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp

private val LabelProp = A2uiProperty.dynamicString("label", required = true)
private val StatusProp =
    A2uiProperty.stringEnum(
        "status",
        enumValues = listOf("info", "success", "warning"),
        required = true,
    )

val StatusBadge: A2uiComponent =
    object : A2uiComponent {
        override val name = "StatusBadge"
        override val description = "Displays a short status pill."
        override val properties = listOf(LabelProp, StatusProp)

        @Composable
        override fun A2uiComponentScope.isReady(properties: A2uiComponentProperties): Boolean =
            properties.bind(LabelProp) != null

        @Composable
        override fun A2uiComponentScope.Content(
            properties: A2uiComponentProperties,
            modifier: Modifier,
        ) {
            val label = properties.bind(LabelProp) ?: return
            val status = properties[StatusProp] ?: "info"
            Surface(
                shape = MaterialTheme.shapes.small,
                color = MaterialTheme.colorScheme.secondaryContainer,
                modifier = modifier,
            ) {
                Text(
                    text = "${status.uppercase()}: $label",
                    style = MaterialTheme.typography.labelMedium,
                    modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp),
                )
            }
        }
    }

// androidx.a2ui implements v0.9.1; match the v0.9.1 catalogId from Step 1.
// To mix basic widgets and StatusBadge on one v0.9.1 surface, pass basicCatalog.components + StatusBadge.
val statusCatalog =
    A2uiCatalog(
        catalogId = "https://example.com/catalogs/status/v0_9/catalog.json",
        components = listOf(StatusBadge),
    )

fun createProcessor(context: Context): A2uiMessageProcessor {
    val basicCatalog =
        materialA2uiBasicCatalogV1(
            image = MaterialA2uiBasicCatalogV1Defaults.image { _, _, _, _, _ -> },
            video = MaterialA2uiBasicCatalogV1Defaults.video { _, _, _ -> },
            audioPlayer = MaterialA2uiBasicCatalogV1Defaults.audioPlayer { _, _, _, _ -> },
            functions = A2uiBasicCatalogV1.Functions(context),
        )
    // Launch processor.collectMessages() in a background coroutine scope
    // (such as viewModelScope) to process queued messages:
    val processor = A2uiMessageProcessor(catalogs = listOf(basicCatalog, statusCatalog))
    return processor
}
```



> **注意**
  要在不重写视图代码的情况下在 Lit、React 和 Angular 之间共享单个 Web 部件，请参阅 [编写通用 Web 组件](/guides/authoring-universal-components/)。

在两端都注册后，你的智能体可以通过在 `@catalogId` 中用组件目录 ID 标记自定义组件，从而在同一个 v1.0 界面面上组合基础布局组件和 `StatusBadge`（在 v0.9.1 中，每个界面面绑定到单个 `catalogId`）：

#### v1.0



```json
{
  "version": "1.0",
  "createSurface": {
    "surfaceId": "deploy-card",
    "catalogId": "https://a2ui.org/specification/v1_0/catalogs/basic/catalog.json",
    "components": [
      {
        "id": "root",
        "component": "Column",
        "children": ["heading", "build_badge"]
      },
      {
        "id": "heading",
        "component": "Text",
        "text": "Release pipeline"
      },
      {
        "id": "build_badge",
        "@catalogId": "https://example.com/catalogs/status/v1/catalog.json",
        "component": "StatusBadge",
        "label": "All checks passing",
        "status": "success"
      }
    ]
  }
}
```



#### v0.9.1



```json
[
  {
    "version": "v0.9",
    "createSurface": {
      "surfaceId": "deploy-card",
      "catalogId": "https://example.com/catalogs/status/v0_9/catalog.json"
    }
  },
  {
    "version": "v0.9",
    "updateComponents": {
      "surfaceId": "deploy-card",
      "components": [
        {
          "id": "root",
          "component": "StatusBadge",
          "label": "All checks passing",
          "status": "success"
        }
      ]
    }
  }
]
```



## 高级组件目录功能

### 自定义函数和输入校验器

组件目录的 `functions` 映射向生成的界面面暴露自定义客户端能力，而无需服务端往返：

| 能力                     | v1.0 `returnType` 和调用方                                         | 典型用途                                                                                     |
| ------------------------------ | --------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- || 设备本地数据和状态 | `"string"`、`"number"`、`"boolean"` 或 `"object"`（`"rendererOnly"`） | 读取未存储在服务端的设备时区、区域设置或平台能力。 |
| 设备本地原生操作 | `"void"`（`"rendererOnly"`、`"requiresUserActivation": true`） | 从用户发起的 `Action` 触发原生分享面板、剪贴板写入或深度链接。 |
| 本地格式化与计算 | `"string"`、`"number"`、`"array"` 或 `"any"`（`"rendererOrAgent"`） | 基于绑定的数据模型字段响应式计算派生值。 |
| 输入验证（`@checks`） | `"validationResult"`（`"rendererOnly"`；v0.9.1 中为 `"boolean"`） | 同步验证用户输入，并在 v1.0 中返回 `{"valid": false, "message": "..."}`。 |

在 v1.0 中，每个 [`FunctionDefinition`](/specification/v1.0/schemas/#catalog_definition.json/$defs/FunctionDefinition) 在函数对象顶层声明 `returnType`，并在 `properties` 内使用 `"@call"`。你可以将 `allowedCallers` 设置为 `"rendererOnly"`（默认）、`"agentOnly"` 或 `"rendererOrAgent"`。有副作用的设备函数可以设置 `"requiresUserActivation": true`，使其仅能从直接用户交互中运行；需要用户激活的函数必须将 `allowedCallers` 保持为 `"rendererOnly"`（或省略它）。

在 v0.9.1 独立文件中，函数将 `"call"` 和 `"returnType": {"const": "..."}` 放在 `properties` 内，验证规则返回 `"boolean"`。当 v0.9.1 渲染器在 `a2uiClientCapabilities` 中声明内联组件目录时，`MessageProcessor` 会将 `functions` 映射转换为 [`client_capabilities.json`](/specification/v0.9.1/schemas/#client_capabilities.json/$defs/FunctionDefinition) 定义的数组格式。

#### v1.0



```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://example.com/catalogs/pricing/v1/catalog.json",
  "catalogId": "https://example.com/catalogs/pricing/v1/catalog.json",
  "protocolVersion": "1.0",
  "functions": {
    "shareProduct": {
      "type": "object",
      "description": "Opens the device share sheet for a product link.",
      "returnType": "void",
      "allowedCallers": "rendererOnly",
      "requiresUserActivation": true,
      "properties": {
        "@call": {"const": "shareProduct"},
        "args": {
          "type": "object",
          "properties": {
            "title": {"$ref": "common_types.json#/$defs/DynamicString"},
            "url": {"$ref": "common_types.json#/$defs/DynamicString"}
          },
          "required": ["title", "url"],
          "unevaluatedProperties": false
        }
      },
      "required": ["@call", "args"]
    },
    "validDiscount": {
      "type": "object",
      "description": "Checks that a discount percentage is between 0 and 70.",
      "returnType": "validationResult",
      "allowedCallers": "rendererOnly",
      "properties": {
        "@call": {"const": "validDiscount"},
        "args": {
          "type": "object",
          "properties": {
            "percentOff": {"$ref": "common_types.json#/$defs/DynamicNumber"}
          },
          "required": ["percentOff"],
          "unevaluatedProperties": false
        }
      },
      "required": ["@call", "args"]
    }
  },
  "$defs": {
    "anyComponent": {"not": {}},
    "anyFunction": {
      "oneOf": [{"$ref": "#/functions/shareProduct"}, {"$ref": "#/functions/validDiscount"}]
    }
  }
}
```



#### v0.9.1



```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://example.com/catalogs/pricing/v0_9/catalog.json",
  "catalogId": "https://example.com/catalogs/pricing/v0_9/catalog.json",
  "functions": {
    "shareProduct": {
      "type": "object",
      "description": "Opens the device share sheet for a product link.",
      "properties": {
        "call": {"const": "shareProduct"},
        "args": {
          "type": "object",
          "properties": {
            "title": {
              "$ref": "https://a2ui.org/specification/v0_9/common_types.json#/$defs/DynamicString"
            },
            "url": {
              "$ref": "https://a2ui.org/specification/v0_9/common_types.json#/$defs/DynamicString"
            }
          },
          "required": ["title", "url"],
          "unevaluatedProperties": false
        },
        "returnType": {"const": "void"}
      },
      "required": ["call", "args"],
      "unevaluatedProperties": false
    },
    "validDiscount": {
      "type": "object",
      "description": "Checks that a discount percentage is between 0 and 70.",
      "properties": {
        "call": {"const": "validDiscount"},
        "args": {
          "type": "object",
          "properties": {
            "percentOff": {
              "$ref": "https://a2ui.org/specification/v0_9/common_types.json#/$defs/DynamicNumber"
            }
          },
          "required": ["percentOff"],
          "unevaluatedProperties": false
        },
        "returnType": {"const": "boolean"}
      },
      "required": ["call", "args"],
      "unevaluatedProperties": false
    }
  },
  "$defs": {
    "anyComponent": {"not": {}},
    "anyFunction": {
      "oneOf": [{"$ref": "#/functions/shareProduct"}, {"$ref": "#/functions/validDiscount"}]
    }
  }
}
```



在客户端，在组件目录上注册匹配的函数实现（`FunctionImplementation` 或 `A2uiFunction`）：

#### TypeScript



```typescript
import {z} from 'zod';

import {
  Catalog,
  DynamicNumberSchema,
  DynamicStringSchema,
  createFunctionImplementation,
} from '@a2ui/web_core/v1_0';

const shareProductFn = createFunctionImplementation(
  {
    name: 'shareProduct',
    returnType: 'void',
    allowedCallers: 'rendererOnly',
    requiresUserActivation: true,
    schema: z.object({title: DynamicStringSchema, url: DynamicStringSchema}),
  },
  ({title, url}) => {
    void navigator.share?.({title: String(title), url: String(url)});
  },
);

const validDiscountFn = createFunctionImplementation(
  {
    name: 'validDiscount',
    returnType: 'validationResult',
    allowedCallers: 'rendererOnly',
    schema: z.object({percentOff: DynamicNumberSchema}),
  },
  ({percentOff}) => {
    const pct = Number(percentOff);
    return pct >= 0 && pct <= 70
      ? {valid: true}
      : {valid: false, message: 'Discount must be between 0% and 70%.'};
  },
);

export const pricingCatalog = new Catalog(
  'https://example.com/catalogs/pricing/v1/catalog.json',
  '1.0',
  [],
  [shareProductFn, validDiscountFn],
);
```



#### Dart



```dart
import 'package:a2ui_core/a2ui_core.dart';
import 'package:a2ui_flutter/a2ui_flutter.dart';
import 'package:json_schema_builder/json_schema_builder.dart';

final class ShareProductFunction extends FunctionImplementation {
  ShareProductFunction()
      : super(
          name: 'shareProduct',
          returnType: A2uiReturnType.void_,
          allowedCallers: AllowedCallers.rendererOnly,
          requiresUserActivation: true,
          argumentSchema: Schema.object(
            properties: {
              'title': CommonSchemasV1.dynamicString,
              'url': CommonSchemasV1.dynamicString,
            },
            required: ['title', 'url'],
          ),
        );

  @override
  Object? execute(
    Map<String, dynamic> args,
    DataContext context, [
    CancellationSignal? cancellationSignal,
  ]) {
    final String title = args['title']?.toString() ?? '';
    final String url = args['url']?.toString() ?? '';
    // Invoke platform share sheet with title and url.
    return null;
  }
}

final class ValidDiscountFunction extends FunctionImplementation {
  ValidDiscountFunction()
      : super(
          name: 'validDiscount',
          returnType: A2uiReturnType.validationResult,
          allowedCallers: AllowedCallers.rendererOnly,
          argumentSchema: Schema.object(
            properties: {'percentOff': CommonSchemasV1.dynamicNumber},
            required: ['percentOff'],
          ),
        );

  @override
  Object? execute(
    Map<String, dynamic> args,
    DataContext context, [
    CancellationSignal? cancellationSignal,
  ]) {
    final num pct = (args['percentOff'] as num?) ?? -1;
    return pct >= 0 && pct <= 70
        ? const ValidationResult.ok()
        : const ValidationResult(
            valid: false,
            message: 'Discount must be between 0% and 70%.',
          );
  }
}

final pricingCatalog = Catalog<ComponentImplementation, FunctionImplementation>(
  id: 'https://example.com/catalogs/pricing/v1/catalog.json',
  protocolVersion: A2uiProtocolVersion.v1_0,
  functions: [ShareProductFunction(), ValidDiscountFunction()],
);
```



#### Swift



```swift
import A2UICore
import JSONSchema
import OrderedJSON

struct ShareProductFunction: FunctionImplementation {
  let api = FunctionAPI(
    name: "shareProduct",
    returnType: .void,
    schema: try! Schema(
      instance: """
        {
          "type": "object",
          "properties": {
            "title": { "type": ["string", "object"] },
            "url": { "type": ["string", "object"] }
          },
          "required": ["title", "url"]
        }
        """
    ),
    allowedCallers: .rendererOnly,
    requiresUserActivation: true
  )

  @MainActor
  func evaluate(
    arguments: [String: JSONValue],
    context: DataContext
  ) throws -> JSONValue {
    // Present ShareLink or UIActivityViewController with resolved title and url.
    return .null
  }
}

struct ValidDiscountFunction: FunctionImplementation {
  let api = FunctionAPI(
    name: "validDiscount",
    returnType: .validationResult,
    schema: try! Schema(
      instance: """
        {
          "type": "object",
          "properties": {
            "percentOff": { "type": ["number", "object"] }
          },
          "required": ["percentOff"]
        }
        """
    ),
    allowedCallers: .rendererOnly
  )

  @MainActor
  func evaluate(
    arguments: [String: JSONValue],
    context: DataContext
  ) throws -> JSONValue {
    let pct = arguments["percentOff"]?.doubleValue
      ?? arguments["percentOff"]?.intValue.map(Double.init)
      ?? -1
    if pct >= 0 && pct <= 70 {
      return .object(["valid": .bool(true)])
    }
    return .object([
      "valid": .bool(false),
      "message": .string("Discount must be between 0% and 70%."),
    ])
  }
}

let pricingCatalog = Catalog<AnyComponentAPI>(
  id: "https://example.com/catalogs/pricing/v1/catalog.json",
  protocolVersion: .v10,
  functions: [ShareProductFunction(), ValidDiscountFunction()]
)
```



#### Kotlin



```kotlin
import androidx.a2ui.compose.ui.A2uiCatalog
import androidx.a2ui.model.catalog.A2uiFunction
import androidx.a2ui.model.catalog.A2uiFunctionDefinition
import androidx.a2ui.model.catalog.A2uiFunctionReturnType
import androidx.a2ui.model.protocol.A2uiException
import androidx.a2ui.model.protocol.A2uiExecutionContext
import androidx.a2ui.model.schema.A2uiObjectSchema
import androidx.a2ui.model.schema.A2uiSchema
import androidx.a2ui.model.schema.commontypes.A2uiDynamicNumberSchema
import androidx.a2ui.model.schema.commontypes.A2uiDynamicStringSchema

class ShareProductFunction(
    private val onShare: (title: String, url: String) -> Unit,
) : A2uiFunction {
    override val definition =
        object : A2uiFunctionDefinition {
            override val name = "shareProduct"
            override val description = "Opens the device share sheet for a product link."
            override val returnType = A2uiFunctionReturnType.VOID
            override val argumentSchema: A2uiSchema =
                A2uiObjectSchema(
                    properties =
                        mapOf(
                            "title" to A2uiDynamicStringSchema.DEFAULT_INSTANCE,
                            "url" to A2uiDynamicStringSchema.DEFAULT_INSTANCE,
                        ),
                    required = setOf("title", "url"),
                    isAdditionalPropertiesAllowed = false,
                )
        }

    override fun execute(args: Map<String, Any>, executionContext: A2uiExecutionContext): Any? {
        val title =
            args["title"] as? String
                ?: throw A2uiException.A2uiRuntimeException("shareProduct requires a string 'title'")
        val url =
            args["url"] as? String
                ?: throw A2uiException.A2uiRuntimeException("shareProduct requires a string 'url'")
        onShare(title, url)
        return Unit
    }
}

object ValidDiscountFunction : A2uiFunction {
    override val definition =
        object : A2uiFunctionDefinition {
            override val name = "validDiscount"
            override val description = "Checks that a discount percentage is between 0 and 70."
            override val returnType = A2uiFunctionReturnType.BOOLEAN
            override val argumentSchema: A2uiSchema =
                A2uiObjectSchema(
                    properties = mapOf("percentOff" to A2uiDynamicNumberSchema.DEFAULT_INSTANCE),
                    required = setOf("percentOff"),
                    isAdditionalPropertiesAllowed = false,
                )
        }

    override fun execute(args: Map<String, Any>, executionContext: A2uiExecutionContext): Any? {
        val pct = (args["percentOff"] as? Number)?.toDouble() ?: return false
        return pct in 0.0..70.0
    }
}

// androidx.a2ui implements v0.9.1, where validation rules return A2uiFunctionReturnType.BOOLEAN.
val pricingCatalog =
    A2uiCatalog(
        catalogId = "https://example.com/catalogs/pricing/v0_9/catalog.json",
        components = emptyList(),
        functions =
            listOf(
                ShareProductFunction { title, url ->
                    // Launch Intent.ACTION_SEND chooser with title and url.
                },
                ValidDiscountFunction,
            ),
    )
```



### 子插槽和布局约束

承载嵌套组件的组件引用 [`ChildList`](/specification/v1.0/schemas/#common_types.json/$defs/ChildList)（子 ID 数组或数据绑定的集合模板）或 [`ComponentId`](/specification/v1.0/schemas/#common_types.json/$defs/ComponentId)（单个子插槽）。

在 v1.0 中，[`ComponentDefinition`](/specification/v1.0/schemas/#catalog_definition.json/$defs/ComponentDefinition) 还可以通过 `allowedParents`（例如 `["Column", "List"]`，或仅限根级的模态框使用 `["Surface"]`）和 `allowedChildren`（`["Button"]`）来约束放置位置。`"Surface"` 是保留名称，不能用作组件名称，并且 v1.0 标识符必须遵循 Unicode UAX #31，且不能以 `@` 开头。

#### v1.0



```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://example.com/catalogs/shop/v1/catalog.json",
  "catalogId": "https://example.com/catalogs/shop/v1/catalog.json",
  "protocolVersion": "1.0",
  "components": {
    "ProductCard": {
      "type": "object",
      "allowedParents": ["Column", "List"],
      "allowedChildren": ["Button"],
      "properties": {
        "component": {"const": "ProductCard"},
        "name": {"$ref": "common_types.json#/$defs/DynamicString"},
        "price": {"$ref": "common_types.json#/$defs/DynamicNumber"},
        "children": {"$ref": "common_types.json#/$defs/ChildList"},
        "onSelect": {"$ref": "common_types.json#/$defs/Action"}
      },
      "required": ["component", "name", "price"]
    }
  },
  "$defs": {
    "anyComponent": {
      "oneOf": [{"$ref": "#/components/ProductCard"}],
      "discriminator": {"propertyName": "component"}
    },
    "anyFunction": {"not": {}}
  }
}
```



#### v0.9.1



```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://example.com/catalogs/shop/v0_9/catalog.json",
  "catalogId": "https://example.com/catalogs/shop/v0_9/catalog.json",
  "components": {
    "ProductCard": {
      "type": "object",
      "allOf": [
        {
          "$ref": "https://a2ui.org/specification/v0_9/common_types.json#/$defs/ComponentCommon"
        },
        {
          "type": "object",
          "properties": {
            "component": {"const": "ProductCard"},
            "name": {
              "$ref": "https://a2ui.org/specification/v0_9/common_types.json#/$defs/DynamicString"
            },
            "price": {
              "$ref": "https://a2ui.org/specification/v0_9/common_types.json#/$defs/DynamicNumber"
            },
            "children": {
              "$ref": "https://a2ui.org/specification/v0_9/common_types.json#/$defs/ChildList"
            },
            "onSelect": {
              "$ref": "https://a2ui.org/specification/v0_9/common_types.json#/$defs/Action"
            }
          },
          "required": ["component", "name", "price"]
        }
      ],
      "unevaluatedProperties": false
    }
  },
  "$defs": {
    "anyComponent": {
      "oneOf": [{"$ref": "#/components/ProductCard"}],
      "discriminator": {"propertyName": "component"}
    },
    "anyFunction": {"not": {}}
  }
}
```



在客户端渲染器中，`ChildList` 插槽解析为子引用，你通过框架适配器（`buildChild`、`this.renderNode`、`ComponentHostComponent`、`ComponentNodeView`，或带 `A2uiComponent` 的 `observeA2uiComponentState`）渲染这些子引用，而 `Action` 属性会触发事件或函数执行（Jetpack Compose 中为 `dispatchAction`）：

#### Flutter



```dart
import 'package:a2ui_core/a2ui_core.dart';
import 'package:a2ui_flutter/a2ui_flutter.dart';
import 'package:flutter/material.dart';
import 'package:json_schema_builder/json_schema_builder.dart';

final productCard = ComponentImplementation(
  name: 'ProductCard',
  allowedParents: ['Column', 'List'],
  allowedChildren: ['Button'],
  schema: Schema.object(
    properties: {
      'component': Schema.string(enumValues: ['ProductCard']),
      'name': CommonSchemasV1.dynamicString,
      'price': CommonSchemasV1.dynamicNumber,
      'children': CommonSchemas.childList,
      'onSelect': CommonSchemas.action,
    },
    required: ['component', 'name', 'price'],
  ),
  builder: (context, node, props, buildChild) {
    final String name = props.string('name') ?? '';
    final num price = props.number('price') ?? 0;
    final VoidCallback? onSelect = props.isValid ? props.action('onSelect') : null;
    final List<Widget> children = [
      for (final child in props.children('children')) buildChild(child),
    ];
    return Card(
      child: InkWell(
        onTap: onSelect,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('$name (USD $price)'),
            Row(children: children),
          ],
        ),
      ),
    );
  },
);
```



#### React



```tsx
import {z} from 'zod';

import {createComponentImplementation} from '@a2ui/react';
import {
  ActionSchema,
  ChildListSchema,
  DynamicNumberSchema,
  DynamicStringSchema,
} from '@a2ui/web_core/v1_0';

export const ProductCard = createComponentImplementation(
  {
    name: 'ProductCard',
    allowedParents: ['Column', 'List'],
    allowedChildren: ['Button'],
    schema: z.object({
      name: DynamicStringSchema,
      price: DynamicNumberSchema,
      children: ChildListSchema.optional(),
      onSelect: ActionSchema.optional(),
    }),
  },
  ({props, buildChild}) => (
    <article onClick={() => void props.onSelect?.()}>
      <h3>
        {String(props.name ?? '')} (USD {Number(props.price ?? 0)})
      </h3>
      <div>
        {props.children?.map(ref =>
          typeof ref === 'string' ? buildChild(ref) : buildChild(ref.id, ref.basePath),
        )}
      </div>
    </article>
  ),
);
```



#### Lit



```typescript
import {html} from 'lit';
import {customElement} from 'lit/decorators.js';
import {z} from 'zod';

import {A2uiLitElement} from '@a2ui/lit';
import {
  ActionSchema,
  ChildListSchema,
  DynamicNumberSchema,
  DynamicStringSchema,
} from '@a2ui/web_core/v1_0';

const ProductCardApi = {
  name: 'ProductCard',
  allowedParents: ['Column', 'List'],
  allowedChildren: ['Button'],
  schema: z.object({
    name: DynamicStringSchema,
    price: DynamicNumberSchema,
    children: ChildListSchema.optional(),
    onSelect: ActionSchema.optional(),
  }),
};

@customElement('app-product-card')
export class ProductCardElement extends A2uiLitElement<typeof ProductCardApi> {
  static readonly tagName = 'app-product-card';
  protected override readonly api = ProductCardApi;

  override render() {
    const {name, price, children, onSelect} = this.controller.props;
    return html`
      <article @click=${() => void onSelect?.()}>
        <h3>${name ?? ''} (USD ${price ?? 0})</h3>
        <div>${children?.map(ref => this.renderNode(ref))}</div>
      </article>
    `;
  }
}
```



#### Angular



```typescript
import {ChangeDetectionStrategy, Component, computed} from '@angular/core';
import {z} from 'zod';

import {
  CatalogComponent,
  type Child,
  ComponentHostComponent,
  createComponentImplementation,
} from '@a2ui/angular';
import {type ComponentApi} from '@a2ui/web_core';
import {
  ActionSchema,
  ChildListSchema,
  DynamicNumberSchema,
  DynamicStringSchema,
} from '@a2ui/web_core/v1_0';

const ProductCardApi = {
  name: 'ProductCard',
  allowedParents: ['Column', 'List'],
  allowedChildren: ['Button'],
  schema: z.object({
    name: DynamicStringSchema,
    price: DynamicNumberSchema,
    children: ChildListSchema.optional(),
    onSelect: ActionSchema.optional(),
  }),
} satisfies ComponentApi;

@Component({
  selector: 'app-product-card',
  imports: [ComponentHostComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article (click)="handleSelect()">
      <h3>{{ name() }} (USD {{ price() }})</h3>
      @for (child of children(); track trackChild($index, child)) {
        <a2ui-v09-component-host [componentKey]="child" [surfaceId]="surfaceId()" />
      }
    </article>
  `,
})
export class ProductCardComponent extends CatalogComponent<typeof ProductCardApi> {
  readonly name = computed(() => {
    const value = this.props().name?.value();
    return typeof value === 'string' ? value : '';
  });
  readonly price = computed(() => {
    const value = this.props().price?.value();
    return typeof value === 'number' ? value : 0;
  });
  readonly children = computed(() => this.props().children?.value() ?? []);
  readonly trackChild = (_index: number, item: Child) => `${item.basePath}/${item.id}`;

  protected handleSelect(): void {
    const action: unknown = this.props().onSelect?.value();
    if (typeof action === 'function') action();
  }
}

export const ProductCard = createComponentImplementation(ProductCardApi, ProductCardComponent);
```



#### SwiftUI



```swift
import A2UICore
import A2UISwiftUI
import JSONSchema
import SwiftUI

let productCardSchema = try! Schema(
  instance: """
    {
      "type": "object",
      "properties": {
        "component": { "const": "ProductCard" },
        "name": { "type": ["string", "object"] },
        "price": { "type": ["number", "object"] },
        "children": { "type": ["array", "object"] },
        "onSelect": { "type": "object" }
      },
      "required": ["component", "name", "price"]
    }
    """
)

@MainActor
let productCard = ComponentImplementation(
  api: AnyComponentAPI(
    name: "ProductCard",
    schema: productCardSchema,
    allowedParents: ["Column", "List"],
    allowedChildren: ["Button"]
  )
) { node in
  let name = node.string(for: "name") ?? ""
  let price = node.double(for: "price") ?? 0
  let onSelect = node.action(for: "onSelect", userActivation: true)
  return VStack(alignment: .leading) {
    Button(action: { onSelect?() }) {
      Text("\(name) (USD \(price, specifier: "%.2f"))")
    }
    HStack {
      ForEach(node.children(for: "children")) { child in
        ComponentNodeView(node: child)
      }
    }
  }
}
```



#### Jetpack Compose



```kotlin
import java.util.Locale

import androidx.a2ui.compose.runtime.A2uiComponentProperties
import androidx.a2ui.compose.runtime.A2uiComponentScope
import androidx.a2ui.compose.runtime.A2uiComponentState
import androidx.a2ui.compose.runtime.A2uiProperty
import androidx.a2ui.compose.runtime.observeA2uiComponentState
import androidx.a2ui.compose.ui.A2uiComponent
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Card
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.key
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp

private val NameProp = A2uiProperty.dynamicString("name", required = true)
private val PriceProp = A2uiProperty.dynamicNumber("price", required = true)
private val ChildrenProp = A2uiProperty.childList("children")
private val OnSelectProp = A2uiProperty.action("onSelect")

// androidx.a2ui implements v0.9.1, where allowedParents and allowedChildren are not part of the schema.
val ProductCard: A2uiComponent =
    object : A2uiComponent {
        override val name = "ProductCard"
        override val description = "Displays a product with price and child actions."
        override val properties = listOf(NameProp, PriceProp, ChildrenProp, OnSelectProp)

        @Composable
        override fun A2uiComponentScope.isReady(properties: A2uiComponentProperties): Boolean =
            properties.bind(NameProp) != null && properties.bind(PriceProp) != null

        @Composable
        override fun A2uiComponentScope.Content(
            properties: A2uiComponentProperties,
            modifier: Modifier,
        ) {
            val productName = properties.bind(NameProp) ?: return
            val price = properties.bind(PriceProp) ?: return
            val children = properties.bindChildReferences(ChildrenProp).orEmpty()
            val onSelect = properties[OnSelectProp]

            Card(
                modifier =
                    if (onSelect != null) {
                        modifier.fillMaxWidth().clickable { dispatchAction(onSelect) }
                    } else {
                        modifier.fillMaxWidth()
                    }
            ) {
                Column(modifier = Modifier.padding(16.dp)) {
                    Text(
                        text =
                            "$productName (USD " +
                                String.format(Locale.US, "%.2f", price.toDouble()) +
                                ")"
                    )
                    if (children.isNotEmpty()) {
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            for (reference in children) {
                                key(reference.id, reference.baseDataPath) {
                                    val state = observeA2uiComponentState(reference)
                                    if (state is A2uiComponentState.Success) {
                                        A2uiComponent(state.component)
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
```



### 交互操作和输入检查

在交互属性上引用 [`Action`](/specification/v1.0/schemas/#common_types.json/$defs/Action)，让界面面派发服务端事件或运行本地函数（例如 `shareProduct`）。当输入组件支持客户端验证规则（v1.0 中为 `@checks`，v0.9.1 中为 `checks`）时，通过 `allOf` 组合 [`Checkable`](/specification/v1.0/schemas/#common_types.json/$defs/Checkable)，以便渲染器评估绑定的 `CheckRule` 条件，并向你的组件暴露 `isValid` 和 `validationErrors`。

#### v1.0



```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://example.com/catalogs/checkout/v1/catalog.json",
  "catalogId": "https://example.com/catalogs/checkout/v1/catalog.json",
  "protocolVersion": "1.0",
  "components": {
    "DiscountInput": {
      "type": "object",
      "allOf": [{"$ref": "common_types.json#/$defs/Checkable"}],
      "properties": {
        "component": {"const": "DiscountInput"},
        "label": {"$ref": "common_types.json#/$defs/DynamicString"},
        "percentOff": {"$ref": "common_types.json#/$defs/DynamicNumber"},
        "onApply": {"$ref": "common_types.json#/$defs/Action"}
      },
      "required": ["component", "label", "percentOff"]
    }
  },
  "$defs": {
    "anyComponent": {
      "oneOf": [{"$ref": "#/components/DiscountInput"}],
      "discriminator": {"propertyName": "component"}
    },
    "anyFunction": {"not": {}}
  }
}
```



#### v0.9.1



```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://example.com/catalogs/checkout/v0_9/catalog.json",
  "catalogId": "https://example.com/catalogs/checkout/v0_9/catalog.json",
  "components": {
    "DiscountInput": {
      "type": "object",
      "allOf": [
        {
          "$ref": "https://a2ui.org/specification/v0_9/common_types.json#/$defs/ComponentCommon"
        },
        {
          "$ref": "https://a2ui.org/specification/v0_9/common_types.json#/$defs/Checkable"
        },
        {
          "type": "object",
          "properties": {
            "component": {"const": "DiscountInput"},
            "label": {
              "$ref": "https://a2ui.org/specification/v0_9/common_types.json#/$defs/DynamicString"
            },
            "percentOff": {
              "$ref": "https://a2ui.org/specification/v0_9/common_types.json#/$defs/DynamicNumber"
            },
            "onApply": {
              "$ref": "https://a2ui.org/specification/v0_9/common_types.json#/$defs/Action"
            }
          },
          "required": ["component", "label", "percentOff"]
        }
      ],
      "unevaluatedProperties": false
    }
  },
  "$defs": {
    "anyComponent": {
      "oneOf": [{"$ref": "#/components/DiscountInput"}],
      "discriminator": {"propertyName": "component"}
    },
    "anyFunction": {"not": {}}
  }
}
```



### 提示指令和组件目录元数据

在 v1.0 中，顶层 `instructions` 保存 Markdown 指导内容，只要组件目录处于活动状态，`A2uiGenerator` 就会将其追加到 LLM 系统提示中。你还可以在 `metadata.extensions` 下附加自定义键值对（键必须遵循 Unicode UAX #31，且以 `a2ui_` 开头的键保留给官方协议扩展）。在 v0.9.1 中，`instructions` 和 `metadata` 不是顶层组件目录字段；请将提示指导放在组件和属性的 `description` 字符串中。

#### v1.0



```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://example.com/catalogs/shop/v1/catalog.json",
  "catalogId": "https://example.com/catalogs/shop/v1/catalog.json",
  "protocolVersion": "1.0",
  "instructions": "Place `ProductCard` inside `Column` or `List` and pass `Button` IDs to `children`.",
  "metadata": {
    "extensions": {
      "storefrontOwner": "commerce-ui"
    }
  },
  "components": {},
  "$defs": {
    "anyComponent": {"not": {}},
    "anyFunction": {"not": {}}
  }
}
```



#### v0.9.1



```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://example.com/catalogs/shop/v0_9/catalog.json",
  "catalogId": "https://example.com/catalogs/shop/v0_9/catalog.json",
  "description": "Place ProductCard inside Column or List and pass Button IDs to children.",
  "components": {},
  "$defs": {
    "anyComponent": {"not": {}},
    "anyFunction": {"not": {}}
  }
}
```



### 可复用模式定义（$defs）和主题化

将共享的标量或枚举模式（例如 `BadgeTone`）放在 `$defs` 下，与 `anyComponent` 和 `anyFunction` 并列。根据 v1.0 规范，组件目录是自包含的：组件目录内的 `$ref` 目标只能指向本地 `#/$defs/...`、`#/components/...` 或 `#/functions/...` 条目以及允许列表中的 `common_types.json#/$defs/...` 定义，绝不能指向外部 `catalog.json`。在 v0.9.1 中，你还可以声明 `$defs.theme` 来对组件目录级主题令牌进行模式验证。

#### v1.0



```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://example.com/catalogs/shop/v1/catalog.json",
  "catalogId": "https://example.com/catalogs/shop/v1/catalog.json",
  "protocolVersion": "1.0",
  "components": {
    "PromoBanner": {
      "type": "object",
      "properties": {
        "component": {"const": "PromoBanner"},
        "headline": {"$ref": "common_types.json#/$defs/DynamicString"},
        "tone": {"$ref": "#/$defs/BadgeTone"}
      },
      "required": ["component", "headline"]
    }
  },
  "$defs": {
    "BadgeTone": {
      "type": "string",
      "enum": ["sale", "new", "limited"]
    },
    "anyComponent": {
      "oneOf": [{"$ref": "#/components/PromoBanner"}],
      "discriminator": {"propertyName": "component"}
    },
    "anyFunction": {"not": {}}
  }
}
```



#### v0.9.1



```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://example.com/catalogs/shop/v0_9/catalog.json",
  "catalogId": "https://example.com/catalogs/shop/v0_9/catalog.json",
  "components": {
    "PromoBanner": {
      "type": "object",
      "allOf": [
        {
          "$ref": "https://a2ui.org/specification/v0_9/common_types.json#/$defs/ComponentCommon"
        },
        {
          "type": "object",
          "properties": {
            "component": {"const": "PromoBanner"},
            "headline": {
              "$ref": "https://a2ui.org/specification/v0_9/common_types.json#/$defs/DynamicString"
            },
            "tone": {"$ref": "#/$defs/BadgeTone"}
          },
          "required": ["component", "headline"]
        }
      ],
      "unevaluatedProperties": false
    }
  },
  "$defs": {
    "BadgeTone": {
      "type": "string",
      "enum": ["sale", "new", "limited"]
    },
    "theme": {
      "type": "object",
      "properties": {
        "primaryColor": {
          "type": "string",
          "pattern": "^#[0-9a-fA-F]{6}$"
        }
      },
      "additionalProperties": true
    },
    "anyComponent": {
      "oneOf": [{"$ref": "#/components/PromoBanner"}],
      "discriminator": {"propertyName": "component"}
    },
    "anyFunction": {"not": {}}
  }
}
```



### 无障碍

无障碍的自定义组件目录在组件模式和原生组件实现之间划分职责。仅靠 JSON Schema 无法判断控件是从模式属性、可见子文本还是固定原生代码中获取屏幕阅读器名称。请根据每个组件模式的含义在不同实例间的变化程度来设计它。

#### 通用组件与领域特定组件

通用、可复用的控件（例如 `TextField`、`CheckBox` 和 `Slider`）需要在其组件模式中提供 `label` 属性，因为它们的用途因实例而异。如果没有模式 `label` 属性，智能体就没有标准字段来命名用户正在编辑或切换的内容。

领域特定组件（例如 `UsernameInput` 或 `SearchSubmitButton`）已有固定用途。请将其默认无障碍标签直接构建到原生组件实现中，而不是暴露模式 `label` 属性。省略冗余的 `label` 属性可以节省模型令牌，并防止模型在不同屏幕上生成不一致的文本。#### 继承的无障碍属性和渲染器映射

在 v1.0 中，每个组件都在消息信封层级从 [`ComponentCommon`](/specification/v1.0/schemas/#common_types.json/$defs/ComponentCommon) 继承可选的 `@accessibility` 对象。不要重新声明 `@accessibility`，也不要用 `ComponentCommon` 包装 v1.0 组件定义。在 v0.9 和 v0.9.1 中，在每个组件模式中通过 `allOf` 引用一次 [`ComponentCommon`](/specification/v0.9.1/schemas/#common_types.json/$defs/ComponentCommon)，不要重新声明 `id` 或 `accessibility`。

在 v0.9、v0.9.1 和 v1.0 中，[`AccessibilityAttributes`](/specification/v1.0/schemas/#common_types.json/$defs/AccessibilityAttributes) 提供 `label` 和 `description`，两者都接受字面字符串、数据绑定或函数调用。版本 1.0 还添加了 `live`（`"off"`、`"polite"` 或 `"assertive"`）用于实时区域公告，以及 `hidden` 用于将装饰性元素从辅助技术中排除。

智能体可以在任何组件实例上设置 `@accessibility`（或在 v0.9 和 v0.9.1 中设置 `accessibility`），以便在缺少视觉上下文时提供或覆盖辅助文本，例如仅含图标的 `Button`：

#### v1.0



```json
{
  "id": "close_button",
  "component": "Button",
  "child": "close_icon",
  "action": {"event": {"name": "close_dialog"}},
  "@accessibility": {
    "label": "Close dialog",
    "description": {"@path": "/dialog/unsavedWarning"}
  }
}
```



#### v0.9.1



```json
{
  "id": "close_button",
  "component": "Button",
  "child": "close_icon",
  "action": {"event": {"name": "close_dialog"}},
  "accessibility": {
    "label": "Close dialog",
    "description": {"path": "/dialog/unsavedWarning"}
  }
}
```



请注意，v1.0 使用 `@accessibility` 和 `@path`，而 v0.9.1 使用 `accessibility` 和 `path`。

在你的原生组件实现中，将解析后的 `AccessibilityAttributes` 以及可见的子文本或标题映射到平台无障碍 API。在 Web 上使用 WAI-ARIA 属性，在 Flutter 中使用 `Semantics` 部件，在 SwiftUI 中使用 `.accessibilityLabel` 或 `.accessibilityHint` 修饰符。当实例设置 `@accessibility.label` 或 `@accessibility.description`（或在 v0.9 和 v0.9.1 中设置 `accessibility.label` 和 `accessibility.description`）时，让这些值覆盖从可见文本推断出的任何标签（参见 [Catalog-Agnostic Accessibility Requirements](/specification/v1.0-a2ui/#catalog-agnostic-accessibility-requirements)）。

### CI 中的模式一致性测试

当你的后端智能体加载 `status_catalog.json`，而你的客户端在代码中定义模式（使用 Zod、`json_schema_builder`、`JSONSchema`，或 `A2uiProperty` 和 `A2uiSchema`）时，避免将序列化的 JSON 文件作为原始字符串进行比较。代码构建的模式和手工编写的 JSON 文件通常在键顺序、`$schema` 或 `instructions` 字段，以及 `validationSchema` 内的本地化 `#/$defs/...` 指针方面存在差异。

相反，在单元测试中使用 `Catalog.fromJson`（TypeScript 和 Dart）、`Catalog.from_json`（Python）、`JSONSerialization`（Swift）或 `kotlinx.serialization.json.Json`（Kotlin）解析 `status_catalog.json`，并将规范化后的组件目录属性（`id`、`protocolVersion`、组件名称和 `allowedParents`/`allowedChildren`，以及函数 `returnType` 和 `allowedCallers`）与你的客户端组件目录进行比较。

#### TypeScript



```typescript
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';

import {Catalog} from '@a2ui/web_core';

import {statusCatalog} from './status_catalog.js';

test('client statusCatalog matches status_catalog.json', () => {
  const specCatalog = Catalog.fromJson(JSON.parse(readFileSync('./status_catalog.json', 'utf8')));

  assert.equal(statusCatalog.id, specCatalog.id);
  assert.equal(statusCatalog.protocolVersion, specCatalog.protocolVersion);
  assert.deepEqual(
    [...statusCatalog.components.keys()].sort(),
    [...specCatalog.components.keys()].sort(),
  );
  assert.deepEqual(
    [...statusCatalog.functions.keys()].sort(),
    [...specCatalog.functions.keys()].sort(),
  );

  for (const [name, specComp] of specCatalog.components) {
    const clientComp = statusCatalog.components.get(name)!;
    assert.deepEqual(clientComp.allowedParents, specComp.allowedParents);
    assert.deepEqual(clientComp.allowedChildren, specComp.allowedChildren);
  }

  for (const [name, specFn] of specCatalog.functions) {
    const clientFn = statusCatalog.functions.get(name)!;
    assert.equal(clientFn.returnType, specFn.returnType);
    assert.equal(clientFn.allowedCallers, specFn.allowedCallers);
  }
});
```



#### Python



```python
import json
from pathlib import Path

from a2ui.core import Catalog
from my_app.catalog import code_status_catalog

def test_status_catalog_parity() -> None:
    spec_catalog = Catalog.from_json(
        json.loads(Path("./status_catalog.json").read_text(encoding="utf-8"))
    )

    assert code_status_catalog.catalog_id == spec_catalog.catalog_id
    assert code_status_catalog.protocol_version == spec_catalog.protocol_version
    assert set(code_status_catalog.components) == set(spec_catalog.components)
    assert set(code_status_catalog.functions) == set(spec_catalog.functions)

    for name, spec_comp in spec_catalog.components.items():
        code_comp = code_status_catalog.components[name]
        assert code_comp.allowed_parents == spec_comp.allowed_parents
        assert code_comp.allowed_children == spec_comp.allowed_children
        assert set(code_comp.schema.get("properties", {})) == set(
            spec_comp.schema.get("properties", {})
        )

    for name, spec_fn in spec_catalog.functions.items():
        code_fn = code_status_catalog.functions[name]
        assert code_fn.return_type == spec_fn.return_type
        assert code_fn.allowed_callers == spec_fn.allowed_callers
```



#### Dart



```dart
import 'dart:convert';
import 'dart:io';

import 'package:a2ui_core/a2ui_core.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:my_app/status_catalog.dart';

void main() {
  test('Flutter statusCatalog matches status_catalog.json', () {
    final CatalogApi specCatalog = Catalog.fromJson(
      jsonDecode(File('./status_catalog.json').readAsStringSync())
          as Map<String, Object?>,
    );

    expect(statusCatalog.id, specCatalog.id);
    expect(statusCatalog.protocolVersion, specCatalog.protocolVersion);
    expect(
      statusCatalog.components.keys.toSet(),
      specCatalog.components.keys.toSet(),
    );
    expect(
      statusCatalog.functions.keys.toSet(),
      specCatalog.functions.keys.toSet(),
    );

    for (final MapEntry<String, ComponentApi> entry
        in specCatalog.components.entries) {
      final ComponentApi clientComp = statusCatalog.components[entry.key]!;
      expect(clientComp.allowedParents, entry.value.allowedParents);
      expect(clientComp.allowedChildren, entry.value.allowedChildren);
    }

    for (final MapEntry<String, FunctionApi> entry
        in specCatalog.functions.entries) {
      final FunctionApi clientFn = statusCatalog.functions[entry.key]!;
      expect(clientFn.returnType, entry.value.returnType);
      expect(clientFn.allowedCallers, entry.value.allowedCallers);
    }
  });
}
```



#### Swift



```swift
import A2UICore
import Foundation
import Testing

@testable import MyApp

@Test @MainActor
func statusCatalogMatchesSpec() throws {
  let data = try Data(contentsOf: URL(fileURLWithPath: "./status_catalog.json"))
  let spec = try #require(
    JSONSerialization.jsonObject(with: data) as? [String: Any]
  )
  let specComponents = (spec["components"] as? [String: [String: Any]]) ?? [:]
  let specFunctions = (spec["functions"] as? [String: [String: Any]]) ?? [:]

  #expect(statusCatalog.id == spec["catalogId"] as? String)
  #expect(statusCatalog.protocolVersion == spec["protocolVersion"] as? String)
  #expect(Set(statusCatalog.components.keys) == Set(specComponents.keys))
  #expect(
    Set(statusCatalog.functions.keys).subtracting(["@index"])
      == Set(specFunctions.keys)
  )

  for (name, specFn) in specFunctions {
    let clientFn = try #require(statusCatalog.functions[name])
    #expect(clientFn.api.returnType.rawValue == specFn["returnType"] as? String)
    let expectedCallers = (specFn["allowedCallers"] as? String) ?? "rendererOnly"
    #expect(clientFn.api.allowedCallers.rawValue == expectedCallers)
  }
}
```



#### Kotlin



```kotlin
import java.io.File

import androidx.a2ui.compose.ui.toJsonSchemaMap
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import org.junit.Assert.assertEquals
import org.junit.Test

class StatusCatalogParityTest {
    @Test
    fun statusCatalog_matchesSpec() {
        // Compare against the v0.9.1 status_catalog.json file.
        val spec = Json.parseToJsonElement(File("./status_catalog.json").readText()).jsonObject
        val specComponents = spec["components"]?.jsonObject.orEmpty()
        val specFunctions = spec["functions"]?.jsonObject.orEmpty()

        val generated = statusCatalog.toJsonSchemaMap()
        assertEquals(spec["catalogId"]?.jsonPrimitive?.content, generated["catalogId"])
        assertEquals(
            specComponents.keys,
            statusCatalog.components.map { it.name }.toSet(),
        )
        assertEquals(
            specFunctions.keys,
            statusCatalog.functions.map { it.definition.name }.toSet(),
        )

        for ((name, specFn) in specFunctions) {
            val expectedReturn =
                specFn.jsonObject["properties"]
                    ?.jsonObject
                    ?.get("returnType")
                    ?.jsonObject
                    ?.get("const")
                    ?.jsonPrimitive
                    ?.content
            val clientFn = checkNotNull(statusCatalog.functions[name])
            assertEquals(expectedReturn, clientFn.definition.returnType.value)
        }
    }
}
```