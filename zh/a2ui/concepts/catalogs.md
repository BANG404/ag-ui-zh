# 组件目录

> 组件目录如何定义智能体与渲染器之间共享的组件、函数和规则。

规范 URL：https://a2ui.org/concepts/catalogs/

A2UI 组件目录定义了 UI 组件、用于填充数据或处理用户事件的函数，以及智能体和渲染器达成一致的提示指令。由于双方都基于同一份组件目录契约工作，智能体只发送渲染器知道如何原生构建的组件类型和属性，绝不发送原始 HTML、CSS 或可执行脚本。

在下图中，渲染器通过 `supportedCatalogIds` 声明其支持的组件目录，智能体通过在 `createSurface` 中设置 `catalogId` 为界面面选择默认组件目录。共享的组件目录文档包含三个部分：组件（如 `FlightStatusCard` 和 `Column`）、函数（如 `formatCurrency` 和 `saveBoardingPass`），以及智能体 SDK 添加到 LLM 系统提示中的 Markdown `instructions`。



```mermaid
flowchart TD
  Renderer["Renderer"] -- "supportedCatalogIds" --> Agent["Agent"]
  Agent -- "createSurface.catalogId" --> Renderer
  subgraph Catalog["Catalog (https://example.com/catalogs/travel/v1/catalog.json)"]
    Components["components: FlightStatusCard, Column, Text, Button, TextField"]
    Functions["functions: formatCurrency (rendererOnly), saveBoardingPass (agentOnly)"]
    Instructions["instructions: Markdown guidance added to LLM system prompt"]
  end
  Agent --> Catalog
  Renderer --> Catalog
```



## 组件目录

组件目录是组件和函数的集合，充当智能体与渲染器之间的契约。智能体和渲染器都可以同时支持一个或多个组件目录：渲染器在会话开始时声明其 `supportedCatalogIds`，智能体可以针对其中任一组件目录创建界面面，或者在 v1.0 中，通过在单个组件上设置 `@catalogId`、在单个函数调用上设置 `catalogId`，在同一界面面上组合来自多个组件目录的组件和函数。

每个组件目录都有一个 `catalogId` 字符串，通常格式化为 URI，例如 `https://a2ui.org/specification/v1_0/catalogs/basic/catalog.json` 或 `https://example.com/catalogs/travel/v1/catalog.json`，以及可选的 `instructions`、`components` 和 `functions`。连接双方都读取该契约：

1. 在智能体侧，智能体 SDK（`@a2ui/agent`、`a2ui-agent-sdk`、`a2ui_agent`）读取组件模式、函数签名和 `instructions`，以构建 LLM 系统提示并验证出站消息。
2. 在渲染器侧，核心和框架 SDK（`@a2ui/web_core`、`a2ui_core`、`A2UICore`、`androidx.a2ui`）将每个组件模式与原生控件配对，将每个本地函数签名与在客户端运行的代码配对。

## 组件

组件是在客户端原生渲染的 UI 组件，例如 Flutter 控件、React、Lit 或 Angular 组件、SwiftUI 视图或 Jetpack Compose 可组合项，并与其他组件组合形成丰富的 UI。A2UI 界面面不深度嵌套 JSON 对象，而是将组件实例存储在扁平列表中，由父组件引用子组件 ID，使布局便于 LLM 增量流式传输。

组件目录的 `components` 映射中的每个条目都是一个描述一种组件类型的 JSON Schema：

| 部分               | 声明方式                                                      | 作用                                                                                                        |
| :----------------- | :---------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------ |
| 组件类型     | `"component": { "const": "FlightStatusCard" }`                          | 在界面面的扁平组件列表中命名组件类型。                                                      |
| 动态属性 | `$ref` 到 `DynamicString`、`DynamicNumber`、`DynamicBoolean` 等 | 接受字面值、数据绑定（v1.0 中为 `@path`，v0.9.1 中为 `path`）或函数调用（`@call` / `call`）。 |
| 子组件           | `$ref` 到 `ComponentId` 或 `ChildList`                                  | 通过 ID 指向子组件，使界面面保持为扁平列表而非嵌套树。                         |
| 放置规则    | `allowedParents`、`allowedChildren`（v1.0）                              | 限制组件在布局中的出现位置。                                                                |
| 验证         | `$ref` 到 `Checkable`                                                   | 为输入添加一个 `@checks` 数组（v0.9.1 中为 `checks`），包含 `{condition, message}` 规则。                            |
| 操作            | `$ref` 到 `Action`                                                      | 说明用户与组件交互时发生什么：向智能体发送事件或调用函数。        |

在 v1.0 中，任何组件实例都可以携带的可选信封键（`@catalogId`、`@accessibility`、`@metadata`，以及 `Checkable` 组件上的 `@checks`）带有 `@` 前缀，因此自定义组件可以将自己的 `catalogId`、`accessibility`、`metadata` 或 `checks` 属性声明为普通属性。在 v0.9.1 中，`accessibility` 和 `checks` 信封键不带前缀。

以下是组件目录中一个自定义 `FlightStatusCard` 组件模式：

#### v1.0



```json
{
  "FlightStatusCard": {
    "type": "object",
    "description": "Shows a flight's number, fare, and action buttons.",
    "allowedParents": ["Column", "List"],
    "properties": {
      "component": {"const": "FlightStatusCard"},
      "flightNumber": {
        "$ref": "common_types.json#/$defs/DynamicString",
        "description": "IATA flight designator, such as 'NH 105'."
      },
      "fareAmount": {
        "$ref": "common_types.json#/$defs/DynamicNumber",
        "description": "Ticket fare in the booking currency."
      },
      "actions": {
        "$ref": "common_types.json#/$defs/ChildList",
        "description": "Buttons shown in the card footer."
      }
    },
    "required": ["component", "flightNumber"]
  }
}
```



#### v0.9.1



```json
{
  "FlightStatusCard": {
    "type": "object",
    "description": "Shows a flight's number, fare, and action buttons.",
    "allOf": [
      {
        "$ref": "https://a2ui.org/specification/v0_9/common_types.json#/$defs/ComponentCommon"
      },
      {
        "type": "object",
        "properties": {
          "component": {"const": "FlightStatusCard"},
          "flightNumber": {
            "$ref": "https://a2ui.org/specification/v0_9/common_types.json#/$defs/DynamicString",
            "description": "IATA flight designator, such as 'NH 105'."
          },
          "fareAmount": {
            "$ref": "https://a2ui.org/specification/v0_9/common_types.json#/$defs/DynamicNumber",
            "description": "Ticket fare in the booking currency."
          },
          "actions": {
            "$ref": "https://a2ui.org/specification/v0_9/common_types.json#/$defs/ChildList",
            "description": "Buttons shown in the card footer."
          }
        },
        "required": ["component", "flightNumber"]
      }
    ],
    "unevaluatedProperties": false
  }
}
```



## 函数

函数是用于填充 UI 数据（例如格式化绑定属性或检查输入规则）或在用户与组件交互时处理用户事件的具名逻辑。

A2UI 同时支持渲染器侧和智能体侧函数：

1. 渲染器侧函数在组件目录的 `functions` 映射中声明，并在客户端本地运行。它们处理格式化、输入验证、布尔逻辑以及打开 URL 等客户端副作用。在 v1.0 中，智能体还可以通过发送 `callRendererFunction` 并读取返回的 `rendererFunctionResponse` 来远程调用已授权的渲染器侧函数。
2. 智能体侧函数在 v1.0 中引入，在服务端运行，例如检查实时座位库存或验证预订代码。当组件求值一个名称未在渲染器本地组件目录中注册的 `@call` 时，渲染器将其视为智能体侧函数，派发 `callAgentFunction`，并应用返回的 `agentFunctionResponse`。在 v0.9.1 中，函数调用仅在渲染器上运行，组件通过 `action` 事件通知智能体用户交互。

组件目录的 `functions` 映射中的每个条目都声明一个 `returnType`（`"string"`、`"number"`、`"boolean"`、`"array"`、`"object"`、`"any"`、`"void"`，或在 v1.0 中为 `"validationResult"`）以及其参数的 `args` 模式：

#### v1.0



```json
{
  "formatCurrency": {
    "type": "object",
    "description": "Formats a number as a currency string.",
    "returnType": "string",
    "properties": {
      "@call": {"const": "formatCurrency"},
      "args": {
        "type": "object",
        "properties": {
          "value": {
            "$ref": "common_types.json#/$defs/DynamicNumber",
            "description": "The monetary amount."
          },
          "currency": {
            "$ref": "common_types.json#/$defs/DynamicString",
            "description": "The ISO 4217 currency code (e.g., 'USD', 'EUR')."
          }
        },
        "required": ["currency", "value"],
        "unevaluatedProperties": false
      }
    },
    "required": ["@call", "args"]
  }
}
```



#### v0.9.1



```json
{
  "formatCurrency": {
    "type": "object",
    "description": "Formats a number as a currency string.",
    "properties": {
      "call": {"const": "formatCurrency"},
      "args": {
        "type": "object",
        "properties": {
          "value": {
            "$ref": "https://a2ui.org/specification/v0_9/common_types.json#/$defs/DynamicNumber",
            "description": "The monetary amount."
          },
          "currency": {
            "$ref": "https://a2ui.org/specification/v0_9/common_types.json#/$defs/DynamicString",
            "description": "The ISO 4217 currency code (e.g., 'USD', 'EUR')."
          }
        },
        "required": ["currency", "value"],
        "unevaluatedProperties": false
      },
      "returnType": {"const": "string"}
    },
    "required": ["call", "args"],
    "unevaluatedProperties": false
  }
}
```## 在智能体中使用组件目录

智能体从其 JSON 文档中加载组件目录，并通过 `CatalogConfig` 将其传递给 `A2uiGenerator`。生成器使用该组件目录来构建 LLM 系统提示，并验证 LLM 生成的消息。

#### TypeScript



```typescript
import {readFileSync} from 'node:fs';

import {A2uiGenerator, CatalogConfig, ExpressFormatFactory} from '@a2ui/agent';
import {Catalog} from '@a2ui/web_core';

const travelCatalog = Catalog.fromJson(JSON.parse(readFileSync('./catalogs/travel.json', 'utf8')));

const generator = new A2uiGenerator(
  [new CatalogConfig(travelCatalog)],
  undefined,
  new ExpressFormatFactory(),
);
```



#### Python



```python
import json
from pathlib import Path

from a2ui.core import Catalog
from a2ui.inference_formats import ExpressFormatFactory
from a2ui.processor import A2uiGenerator, CatalogConfig

travel_catalog = Catalog.from_json(
    json.loads(Path("./catalogs/travel.json").read_text(encoding="utf-8"))
)

generator = A2uiGenerator(
    catalogs=[CatalogConfig(catalog=travel_catalog)],
    inference_format_factory=ExpressFormatFactory(),
)
```



#### Dart



```dart
import 'dart:convert';
import 'dart:io';

import 'package:a2ui_agent/a2ui_agent.dart';
import 'package:a2ui_core/a2ui_core.dart';

void main() {
  final travelCatalog = Catalog.fromJson(
    jsonDecode(File('./catalogs/travel.json').readAsStringSync())
        as Map<String, Object?>,
  );

  final generator = A2uiGenerator(
    catalogs: [CatalogConfig(travelCatalog)],
    inferenceFormatFactory: const ExpressFormatFactory(),
  );
}
```



Swift（`A2UISwiftCore`、`A2UISwiftUI`）和 Kotlin（`androidx.a2ui`、`androidx.a2ui.compose`）面向客户端渲染；服务端 Agent SDK 包请参阅 [SDK](/concepts/sdks/#agent-sdk)。

## 在渲染器中注册组件目录

渲染器构建一个 `Catalog`，将每个组件模式与原生控件（`ComponentImplementation`）配对，并将每个本地函数签名与运行它的代码（`FunctionImplementation`）配对。然后，它将该组件目录传递给其消息处理器或框架提供程序。

#### Flutter



```dart
import 'package:a2ui_core/a2ui_core.dart';
import 'package:a2ui_flutter/a2ui_flutter.dart';
import 'package:flutter/material.dart';
import 'package:json_schema_builder/json_schema_builder.dart';

final flightStatusCard = ComponentImplementation(
  name: 'FlightStatusCard',
  allowedParents: ['Column', 'List'],
  schema: Schema.object(
    properties: {
      'component': Schema.string(enumValues: ['FlightStatusCard']),
      'flightNumber': CommonSchemasV1.dynamicString,
      'fareAmount': CommonSchemasV1.dynamicNumber,
    },
    required: ['component', 'flightNumber'],
  ),
  builder: (context, node, props, buildChild) {
    final flightNumber = props.string('flightNumber') ?? '';
    final fare = props.number('fareAmount');

    return Card(
      child: ListTile(
        leading: const Icon(Icons.flight_takeoff),
        title: Text('Flight $flightNumber'),
        trailing: fare != null ? Text('\$${fare.toStringAsFixed(2)}') : null,
      ),
    );
  },
);

final travelCatalog = Catalog<ComponentImplementation, FunctionImplementation>(
  id: 'https://example.com/catalogs/travel/v1/catalog.json',
  protocolVersion: A2uiProtocolVersion.v1_0,
  components: [flightStatusCard],
  functions: BasicCatalog.v1_0().functions.values.toList(),
);

final processor = MessageProcessor(catalogs: [travelCatalog]);
```



#### React



```tsx
import {z} from 'zod';

import {createComponentImplementation} from '@a2ui/react';
import {Catalog, type ComponentApi, MessageProcessor} from '@a2ui/web_core';
import {BASIC_FUNCTIONS, DynamicNumberSchema, DynamicStringSchema} from '@a2ui/web_core/v1_0';

const FlightStatusCardApi = {
  name: 'FlightStatusCard',
  allowedParents: ['Column', 'List'],
  schema: z.object({
    flightNumber: DynamicStringSchema,
    fareAmount: DynamicNumberSchema.optional(),
  }),
} satisfies ComponentApi;

const FlightStatusCard = createComponentImplementation(FlightStatusCardApi, ({props}) => {
  const flightNumber = typeof props.flightNumber === 'string' ? props.flightNumber : '';
  const fareAmount = typeof props.fareAmount === 'number' ? props.fareAmount : undefined;

  return (
    <div className="flight-card">
      <strong>Flight {flightNumber}</strong>
      {fareAmount !== undefined && <span>${fareAmount.toFixed(2)}</span>}
    </div>
  );
});

export const travelCatalog = new Catalog(
  'https://example.com/catalogs/travel/v1/catalog.json',
  '1.0',
  [FlightStatusCard],
  BASIC_FUNCTIONS,
);

const processor = new MessageProcessor([travelCatalog]);
```



#### Lit



```typescript
import {html, nothing} from 'lit';
import {customElement} from 'lit/decorators.js';
import {z} from 'zod';

import {A2uiLitElement, type LitComponentApi} from '@a2ui/lit';
import {Catalog, type ComponentApi, MessageProcessor} from '@a2ui/web_core';
import {BASIC_FUNCTIONS, DynamicNumberSchema, DynamicStringSchema} from '@a2ui/web_core/v1_0';

const FlightStatusCardApi = {
  name: 'FlightStatusCard',
  allowedParents: ['Column', 'List'],
  schema: z.object({
    flightNumber: DynamicStringSchema,
    fareAmount: DynamicNumberSchema.optional(),
  }),
} satisfies ComponentApi;

@customElement('flight-status-card')
export class FlightStatusCardElement extends A2uiLitElement<typeof FlightStatusCardApi> {
  static readonly tagName = 'flight-status-card';
  protected override readonly api = FlightStatusCardApi;

  override render() {
    const rawFlight = this.controller?.props?.flightNumber;
    const rawFare = this.controller?.props?.fareAmount;
    const flightNumber = typeof rawFlight === 'string' ? rawFlight : '';
    const fareAmount = typeof rawFare === 'number' ? rawFare : undefined;

    return html`
      <div class="flight-card">
        <strong>Flight ${flightNumber}</strong>
        ${fareAmount !== undefined ? html`<span>$${fareAmount.toFixed(2)}</span>` : nothing}
      </div>
    `;
  }
}

const FlightStatusCard = {
  ...FlightStatusCardApi,
  tagName: FlightStatusCardElement.tagName,
  element: FlightStatusCardElement,
} satisfies LitComponentApi;

export const travelCatalog = new Catalog(
  'https://example.com/catalogs/travel/v1/catalog.json',
  '1.0',
  [FlightStatusCard],
  BASIC_FUNCTIONS,
);

const processor = new MessageProcessor([travelCatalog]);
```



#### Angular



```typescript
import {Component, computed} from '@angular/core';
import {z} from 'zod';

import {
  AngularCatalog,
  BASIC_FUNCTIONS,
  CatalogComponent,
  createComponentImplementation,
  provideA2UI,
} from '@a2ui/angular';
import {type ComponentApi} from '@a2ui/web_core';
import {DynamicNumberSchema, DynamicStringSchema} from '@a2ui/web_core/v1_0';

const FlightStatusCardApi = {
  name: 'FlightStatusCard',
  allowedParents: ['Column', 'List'],
  schema: z.object({
    flightNumber: DynamicStringSchema,
    fareAmount: DynamicNumberSchema.optional(),
  }),
} satisfies ComponentApi;

@Component({
  selector: 'app-flight-status-card',
  template: `
    <div class="flight-card">
      <strong>Flight {{ flightNumber() }}</strong>
      @if (formattedFare(); as fare) {
        <span>\${{ fare }}</span>
      }
    </div>
  `,
})
export class FlightStatusCardComponent extends CatalogComponent<typeof FlightStatusCardApi> {
  readonly flightNumber = computed(() => {
    const flight = this.props().flightNumber?.value();
    return typeof flight === 'string' ? flight : '';
  });
  readonly formattedFare = computed(() => {
    const fare = this.props().fareAmount?.value();
    return typeof fare === 'number' ? fare.toFixed(2) : undefined;
  });
}

export const travelCatalog = new AngularCatalog(
  'https://example.com/catalogs/travel/v1/catalog.json',
  '1.0',
  [createComponentImplementation(FlightStatusCardApi, FlightStatusCardComponent)],
  BASIC_FUNCTIONS,
);

export const appA2uiProviders = provideA2UI({catalogs: [travelCatalog]});
```



#### SwiftUI



```swift
import A2UICore
import A2UISwiftUI
import BasicCatalog
import JSONSchema
import SwiftUI

let flightStatusCard = ComponentImplementation(
  name: "FlightStatusCard",
  schema: try! Schema(
    instance: """
      {
        "type": "object",
        "properties": {
          "component": { "const": "FlightStatusCard" },
          "flightNumber": { "$ref": "common_types.json#/$defs/DynamicString" },
          "fareAmount": { "$ref": "common_types.json#/$defs/DynamicNumber" }
        },
        "required": ["component", "flightNumber"]
      }
      """,
    remoteSchemas: A2UICommonSchema.allSchemas
  ),
  allowedParents: ["Column", "List"]
) { node in
  HStack {
    Image(systemName: "airplane.departure")
    Text("Flight \(node.string(for: "flightNumber") ?? "")")
      .font(.headline)
    Spacer()
    if let fare = node.double(for: "fareAmount") {
      Text(String(format: "$%.2f", fare))
    }
  }
  .padding()
}

let travelCatalog = Catalog(
  id: "https://example.com/catalogs/travel/v1/catalog.json",
  protocolVersion: "1.0",
  components: [flightStatusCard],
  functions: V10BasicFunctions.allFunctions
)

let processor = MessageProcessor(catalogs: [travelCatalog])
```



#### Jetpack Compose



```kotlin
import android.content.Context
import java.util.Locale

import androidx.a2ui.compose.runtime.A2uiComponentProperties
import androidx.a2ui.compose.runtime.A2uiComponentScope
import androidx.a2ui.compose.runtime.A2uiMessageProcessor
import androidx.a2ui.compose.runtime.A2uiProperty
import androidx.a2ui.compose.ui.A2uiCatalog
import androidx.a2ui.compose.ui.A2uiComponent
import androidx.a2ui.compose.ui.catalog.A2uiBasicCatalogV1
import androidx.a2ui.model.processor.A2uiMessageProcessor
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Card
import androidx.compose.material3.Text
import androidx.compose.material3.a2ui.catalog.MaterialA2uiBasicCatalogV1Defaults
import androidx.compose.material3.a2ui.catalog.materialA2uiBasicCatalogV1
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp

private val FlightNumberProp =
    A2uiProperty.dynamicString("flightNumber", required = true)
private val FareAmountProp =
    A2uiProperty.dynamicNumber("fareAmount")

val FlightStatusCard: A2uiComponent =
    object : A2uiComponent {
        override val name = "FlightStatusCard"
        override val description = "Shows a flight's number and fare."
        override val properties = listOf(FlightNumberProp, FareAmountProp)

        @Composable
        override fun A2uiComponentScope.isReady(properties: A2uiComponentProperties): Boolean =
            properties.bind(FlightNumberProp) != null

        @Composable
        override fun A2uiComponentScope.Content(
            properties: A2uiComponentProperties,
            modifier: Modifier,
        ) {
            val flightNumber = properties.bind(FlightNumberProp) ?: return
            val fare = properties.bind(FareAmountProp)?.toDouble()

            Card(modifier = modifier.fillMaxWidth()) {
                Row(
                    modifier = Modifier.fillMaxWidth().padding(16.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                ) {
                    Text(text = "Flight $flightNumber")
                    if (fare != null) {
                        Text(text = String.format(Locale.US, "$%.2f", fare))
                    }
                }
            }
        }
    }

// androidx.a2ui implements v0.9.1, where each surface binds to a single catalogId.
fun createTravelProcessor(context: Context): A2uiMessageProcessor {
    val basicCatalog =
        materialA2uiBasicCatalogV1(
            image = MaterialA2uiBasicCatalogV1Defaults.image { _, _, _, _, _ -> },
            video = MaterialA2uiBasicCatalogV1Defaults.video { _, _, _ -> },
            audioPlayer = MaterialA2uiBasicCatalogV1Defaults.audioPlayer { _, _, _, _ -> },
            functions = A2uiBasicCatalogV1.Functions(context),
        )
    val travelCatalog =
        A2uiCatalog(
            catalogId = "https://example.com/catalogs/travel/v1/catalog.json",
            components = basicCatalog.components + FlightStatusCard,
            functions = basicCatalog.functions,
            themeSchema = basicCatalog.themeSchema,
        )
    // Launch processor.collectMessages() in a background coroutine scope
    // (such as viewModelScope) to process queued messages:
    val processor = A2uiMessageProcessor(catalogs = listOf(travelCatalog))
    return processor
}
```



## 基础组件目录

A2UI 发布了一个基础组件目录，包含 18 个通用组件和 14 个函数。v1.0 模式位于 [`catalogs/basic/v1/catalog.json`](https://github.com/a2ui-project/a2ui/blob/main/catalogs/basic/v1/catalog.json)，v0.9.1 模式位于 [`catalogs/basic/v0_9_1/catalog.json`](https://github.com/a2ui-project/a2ui/blob/main/catalogs/basic/v0_9_1/catalog.json)。

| 类别          | 条目                                                                                                                                                       |
| :---------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 布局            | `Row`, `Column`, `List`, `Card`, `Tabs`, `Modal`, `Divider`                                                                                                   |
| 显示和媒体 | `Text`, `Image`, `Icon`, `Video`, `AudioPlayer`                                                                                                               |
| 输入            | `Button`, `TextField`, `CheckBox`, `ChoicePicker`, `Slider`, `DateTimeInput`                                                                                  |
| 函数         | `formatString`, `formatNumber`, `formatCurrency`, `formatDate`, `pluralize`, `required`, `regex`, `length`, `numeric`, `email`, `openUrl`, `and`, `or`, `not` |

你不必使用基础组件目录。你可以按原样采用它，重新设计其组件样式以匹配你的设计系统，将其与同一界面面上的领域特定组件目录组合使用，或者完全替换它。

有关基于基础组件目录构建的领域组件目录示例，请参阅实验性的 [Google Maps Platform Agentic UI 工具包](https://developers.google.com/maps/ai/agentic-ui-toolkit)。其组件目录 `a2ui://maps-agentic-ui-catalog.json` 在基础组件目录的组件和函数基础上添加了 `GoogleMap` 和 `PlaceDetailsCompact` 组件。该工具包提供适用于 Web（Lit）、Android 和 iOS 的渲染器，因此智能体可以在标准布局控件旁显示地图、路线和地点详情。

<span id="a2ui-catalog-negotiation"></span>

## 组件目录协商和多组件目录界面面

会话开始时，渲染器发送 `supportedCatalogIds` 以列出其支持的组件目录。创建界面面时，智能体从该列表中选择（如果没有匹配项，则不发送 UI）。

#### v1.0

在 `createSurface` 中设置 `catalogId` 以选择界面面的默认组件目录，然后在 `updateComponents` 中的任何组件上添加 `@catalogId`（或在任何函数调用上添加 `catalogId`、`@call`），以指定来自另一个受支持组件目录的条目。

在此示例中，`salesDashboard` 默认使用基础组件目录，而 `chart` 来自自定义图表组件目录：



```json
[
  {
    "version": "1.0",
    "createSurface": {
      "surfaceId": "salesDashboard",
      "catalogId": "https://a2ui.org/specification/v1_0/catalogs/basic/catalog.json"
    }
  },
  {
    "version": "1.0",
    "updateComponents": {
      "surfaceId": "salesDashboard",
      "components": [
        {"id": "root", "component": "Column", "children": ["title", "chart"]},
        {"id": "title", "component": "Text", "text": "Quarterly sales"},
        {
          "id": "chart",
          "component": "BarChart",
          "@catalogId": "https://example.com/catalogs/charts/v1/catalog.json",
          "data": {"@path": "/sales"}
        }
      ]
    }
  }
]
```



<details>
<summary>省略 <code>createSurface.catalogId</code> 时的边界情况</summary>

`createSurface` 中的 `catalogId` 是可选的。如果界面面省略了 `createSurface.catalogId`，则每个组件都必须设置自己的 `@catalogId`，每个函数调用都必须设置自己的 `catalogId`。如果某个条目省略了其组件目录 ID，且界面面也没有默认的 `catalogId`，则渲染器会拒绝该组件或函数调用，而不是回退到 `supportedCatalogIds`。完整的解析规则请参阅 [可混合组件目录和组件解析逻辑](/specification/v1.0-a2ui/#mixable-catalogs-and-component-resolution-logic)。

</details>

#### v0.9.1

智能体在 `createSurface` 中选择单个 `catalogId`，并在该界面面的整个生命周期内锁定：



```json
{
  "version": "v0.9",
  "createSurface": {
    "surfaceId": "salesDashboard",
    "catalogId": "https://a2ui.org/specification/v0_9/catalogs/basic/catalog.json"
  }
}
```