# 如何将 A2UI 集成到客户端

> 将 A2UI 客户端渲染器集成到 Flutter、React、Lit、Angular、SwiftUI 和 Jetpack Compose 应用中的分步指南。

规范 URL：https://a2ui.org/guides/client-integration/

使用 [渲染器 SDK](/concepts/sdks/#renderer-sdk) 将 A2UI [渲染器](/concepts/glossary/#renderer) 集成到 Flutter、React、Lit、Angular、SwiftUI 或 Jetpack Compose 应用中，以显示来自 AI 智能体的交互式 UI 并将用户操作发送回去。

关于智能体侧，请参阅 [如何将 A2UI 集成到智能体](/guides/agent-integration/)。如果你的智能体和渲染器位于同一个二进制文件或代码库中，请结合两份指南，跳过传输步骤，并将消息直接从智能体输出传入渲染管线（智能体 SDK 和渲染器 SDK 共享相同的 [Core SDK](/concepts/sdks/#core-sdk) 数据结构）。要注册内置 Basic 组件目录之外的自定义组件，请参阅 [如何定义组件目录](/guides/defining-a-catalog/) 和 [编写通用 Web 组件](/guides/authoring-universal-components/)。

---

## 步骤 1：安装依赖

为你的目标 UI 框架安装渲染器 SDK 和 Core SDK 包：

#### Flutter



```bash
flutter pub add a2ui_flutter a2ui_core url_launcher
```



#### React



```bash
# Requires react and react-dom ^17.0.0 || ^18.0.0 || ^19.0.0
npm install @a2ui/react @a2ui/web_core @a2ui/markdown-it zod
```



#### Lit



```bash
npm install @a2ui/lit @a2ui/web_core @a2ui/markdown-it lit zod
```



#### Angular



```bash
# Requires @angular/core, @angular/common, and @angular/platform-browser ^21.2.5
npm install @a2ui/angular @a2ui/web_core @a2ui/markdown-it zod
```



#### SwiftUI

将 Swift 包添加到 `Package.swift`（iOS 17+ / macOS 14+）：



```swift
dependencies: [
  .package(url: "https://github.com/a2ui-project/a2ui.git", branch: "main"),
  .package(url: "https://github.com/ajevans99/swift-json-schema", .upToNextMinor(from: "0.13.1")),
],
targets: [
  .target(
    name: "MyApp",
    dependencies: [
      .product(name: "A2UISwiftCore", package: "a2ui"),
      .product(name: "A2UISwiftUI", package: "a2ui"),
      .product(name: "BasicCatalogSwiftUI", package: "a2ui"),
      .product(name: "OrderedJSON", package: "swift-json-schema"),
    ]
  ),
]
```



#### Jetpack Compose

将 `google()` 添加到你的 Gradle 仓库，并在 `androidx.a2ui` 中声明 `build.gradle.kts` 依赖项。`1.0.0-alpha02` 目前在传输层面向 A2UI `v0.9.1`，而 `v1.0` 支持仍在进行中：



```kotlin
dependencies {
    val a2uiVersion = "1.0.0-alpha02"
    implementation("androidx.a2ui:a2ui-model:$a2uiVersion")
    implementation("androidx.a2ui:a2ui-engine:$a2uiVersion")
    implementation("androidx.a2ui.compose:compose-runtime:$a2uiVersion")
    implementation("androidx.a2ui.compose:compose-ui:$a2uiVersion")
    implementation("androidx.compose.material3:material3-a2ui:$a2uiVersion")
}
```



---

## 步骤 2：初始化 MessageProcessor

在会话控制器或服务中创建一个 [`MessageProcessor`](/concepts/glossary/#messageprocessor) 实例，使用内置的 [Basic 组件目录](/specification/v1.0-basic-catalog-implementation-guide/#basic_catalog.json) 和一个操作回调，该回调将用户事件转发到你在[步骤 4](#step-4-connect-transport-and-handle-actions) 中添加的传输方法。

渲染会话的作用域决定了智能体可以修改哪些[界面面](/concepts/glossary/#surface)。在聊天应用中，你可以为每个对话使用一个 `MessageProcessor`，以允许智能体随时通过其 `surfaceId` 更新或删除对话中的任何界面面；或者为每个聊天轮次使用一个 `MessageProcessor`，这样智能体只修改当前轮次中的界面面，并且不需要跨轮次使用唯一的界面面 ID。要在 Basic 组件目录之外注册自定义组件或本地函数，请参阅 [如何定义组件目录](/guides/defining-a-catalog/)。

#### Flutter



```dart
import 'dart:convert';

import 'package:a2ui_core/a2ui_core.dart';
import 'package:a2ui_flutter/a2ui_flutter.dart';
import 'package:a2ui_flutter/basic_catalog.dart';
import 'package:url_launcher/url_launcher.dart';

class AgentSession {
  AgentSession({required this.sendOverTransport}) {
    processor = MessageProcessor<ComponentImplementation>(
      catalogs: [
        basicCatalog(
          openUrl: (url) async {
            await launchUrl(url);
          },
        ),
        // Add custom domain catalogs here (see /guides/defining-a-catalog/).
      ],
      onAction: (action) {
        // Optional (default: null)
        sendToAgent(ActionMessage(version: '1.0', action: action).toJson());
      },
    );
  }

  final void Function(Map<String, Object?> message) sendOverTransport;

  late final MessageProcessor<ComponentImplementation> processor;
}
```



#### React



```ts
import {renderMarkdown} from '@a2ui/markdown-it';
import type {ReactCatalogComponent} from '@a2ui/react';
import {
  type ActionPayload,
  MessageProcessor,
  basicCatalog,
  injectBasicCatalogStyles,
  setMarkdownRenderer,
} from '@a2ui/web_core/v1_0';

injectBasicCatalogStyles();
setMarkdownRenderer(renderMarkdown);

export class AgentSession {
  readonly processor = new MessageProcessor<ReactCatalogComponent>(
    [
      basicCatalog,
      // Add custom domain catalogs here (see /guides/defining-a-catalog/).
    ],
    // Optional (default: undefined)
    (action: ActionPayload) => void this.sendToAgent({version: '1.0', action}),
  );
}
```



#### Lit



```ts
import type {LitComponentApi} from '@a2ui/lit';
import {renderMarkdown} from '@a2ui/markdown-it';
import {
  type ActionPayload,
  MessageProcessor,
  basicCatalog,
  injectBasicCatalogStyles,
  setMarkdownRenderer,
} from '@a2ui/web_core/v1_0';

injectBasicCatalogStyles();
setMarkdownRenderer(renderMarkdown);

export class AgentSession {
  readonly processor = new MessageProcessor<LitComponentApi>(
    [
      basicCatalog,
      // Add custom domain catalogs here (see /guides/defining-a-catalog/).
    ],
    // Optional (default: undefined)
    (action: ActionPayload) => void this.sendToAgent({version: '1.0', action}),
  );
}
```



#### Angular



```ts
import {ApplicationConfig, Injector, inject} from '@angular/core';
import {BasicCatalog, provideA2UI, provideMarkdownRenderer} from '@a2ui/angular';
import {renderMarkdown} from '@a2ui/markdown-it';
import {type ActionPayload, injectBasicCatalogStyles} from '@a2ui/web_core/v1_0';

import {AgentSessionService} from './agent-session.service';

injectBasicCatalogStyles();

export const appConfig: ApplicationConfig = {
  providers: [
    provideA2UI(() => {
      const injector = inject(Injector);
      return {
        catalogs: [
          new BasicCatalog(),
          // Add custom domain catalogs here (see /guides/defining-a-catalog/).
        ],
        // Optional (default: undefined)
        actionHandler: (action: ActionPayload) =>
          void injector.get(AgentSessionService).sendToAgent({version: '1.0', action}),
      };
    }),
    provideMarkdownRenderer(renderMarkdown),
  ],
};
```



#### SwiftUI



```swift
import A2UICore
import A2UISwiftUI
import BasicCatalogSwiftUI
import Combine
import Foundation

@MainActor
final class A2UISessionController: ObservableObject {
  let catalogs: [Catalog<ComponentImplementation>]
  let processor: MessageProcessor
  let sendOverTransport: @Sendable (Data) -> Void

  init(sendOverTransport: @escaping @Sendable (Data) -> Void) {
    self.sendOverTransport = sendOverTransport
    let basic = BasicCatalogImplementation.makeCatalog(version: .v10, locale: .current)
    // Add custom domain catalogs here (see /guides/defining-a-catalog/).
    self.catalogs = [basic]
    self.processor = MessageProcessor(
      catalogs: self.catalogs.map { $0 as any CatalogProtocol }
    )
    self.processor.outboundListener = { [weak self] message in
      // Optional (default: nil); receives .action, .callAgentFunction, .rendererFunctionResponse, and .error.
      Task { @MainActor [weak self] in
        try? self?.sendToAgent(message: message)
      }
    }
  }
}
```



#### Jetpack Compose



```kotlin
import android.app.Application
import androidx.a2ui.compose.runtime.A2uiMessageParser
import androidx.a2ui.compose.ui.A2uiMessageProcessor
import androidx.a2ui.compose.ui.catalog.A2uiBasicCatalogV1
import androidx.a2ui.model.catalog.functions.A2uiLocaleProvider
import androidx.a2ui.model.processor.A2uiSurfaceModel
import androidx.a2ui.model.processor.processInput
import androidx.compose.material3.a2ui.catalog.MaterialA2uiBasicCatalogV1Defaults
import androidx.compose.material3.a2ui.catalog.materialA2uiBasicCatalogV1
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.CoroutineStart
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.launch

class AgentSessionViewModel(application: Application) : AndroidViewModel(application) {
    val basicCatalog = materialA2uiBasicCatalogV1(
        image = MaterialA2uiBasicCatalogV1Defaults.image { _, _, _, _, _ -> },
        video = MaterialA2uiBasicCatalogV1Defaults.video { _, _, _ -> },
        audioPlayer = MaterialA2uiBasicCatalogV1Defaults.audioPlayer { _, _, _, _ -> },
        functions = A2uiBasicCatalogV1.Functions(application, A2uiLocaleProvider.Default),
    )

    private val parser = A2uiMessageParser()
    val processor = A2uiMessageProcessor(
        catalogs = listOf(
            basicCatalog,
            // Add custom domain catalogs here (see /guides/defining-a-catalog/).
        ),
    )

    val a2uiSurfaces: StateFlow<List<A2uiSurfaceModel>> = processor.activeSurfaces

    init {
        viewModelScope.launch(Dispatchers.Default) {
            processor.collectMessages()
        }
        viewModelScope.launch(start = CoroutineStart.UNDISPATCHED) {
            processor.outboundEvents.collect { event ->
                handleOutboundEvent(event)
            }
        }
    }
}
```



---

## 步骤 3：挂载界面面视图

创建一个容器视图，订阅 `MessageProcessor` 上的活动[界面面](/concepts/glossary/#surface)，并为每个界面面渲染一个 A2UI 界面面组件。当 `createSurface` 到达时，你的容器挂载新的界面面；当 `deleteSurface` 到达时，卸载它们；而每个已挂载的界面面在内部观察自己的组件树和 `DataModel`，以便在 `updateComponents` 和 `updateDataModel` 消息到达时就地更新子组件。

#### Flutter



```dart
import 'package:a2ui_core/a2ui_core.dart';
import 'package:a2ui_flutter/a2ui_flutter.dart';
import 'package:flutter/material.dart';

class AgentSurfacesView extends StatefulWidget {
  const AgentSurfacesView({super.key, required this.processor});

  final MessageProcessor<ComponentImplementation> processor;

  @override
  State<AgentSurfacesView> createState() => _AgentSurfacesViewState();
}

class _AgentSurfacesViewState extends State<AgentSurfacesView> {
  late final Subscription _createdSub;
  late final Subscription _deletedSub;

  @override
  void initState() {
    super.initState();
    _createdSub = widget.processor.model.onSurfaceCreated.subscribe((_) {
      setState(() {});
    });
    _deletedSub = widget.processor.model.onSurfaceDeleted.subscribe((_) {
      setState(() {});
    });
  }

  @override
  void dispose() {
    _createdSub.unsubscribe();
    _deletedSub.unsubscribe();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final surfaces = widget.processor.model.allSurfaces;
    return ListView(
      children: [
        for (final surface in surfaces)
          KeyedSubtree(
            key: ValueKey(surface.id),
            child: A2uiSurface(surface: surface),
          ),
      ],
    );
  }
}
```



#### React



```tsx
import {A2uiSurface, type ReactCatalogComponent} from '@a2ui/react';
import type {MessageProcessor, SurfaceModel} from '@a2ui/web_core/v1_0';
import {useEffect, useState} from 'react';

export function AgentSurfaces({processor}: {processor: MessageProcessor<ReactCatalogComponent>}) {
  const [surfaces, setSurfaces] = useState<SurfaceModel<ReactCatalogComponent>[]>(() =>
    Array.from(processor.getSurfaces().values()),
  );

  useEffect(() => {
    const sync = () => setSurfaces(Array.from(processor.getSurfaces().values()));
    const createdSub = processor.onSurfaceCreated(sync);
    const deletedSub = processor.onSurfaceDeleted(sync);
    sync();
    return () => {
      createdSub.unsubscribe();
      deletedSub.unsubscribe();
    };
  }, [processor]);

  return (
    <div className="a2ui-surfaces">
      {surfaces.map(surface => (
        <A2uiSurface key={surface.id} surface={surface} />
      ))}
    </div>
  );
}
```



#### Lit



```ts
import '@a2ui/lit';
import type {LitComponentApi} from '@a2ui/lit';
import type {MessageProcessor, Subscription} from '@a2ui/web_core/v1_0';
import {LitElement, type PropertyValues, html} from 'lit';
import {customElement, property} from 'lit/decorators.js';
import {repeat} from 'lit/directives/repeat.js';

@customElement('agent-surfaces')
export class AgentSurfacesElement extends LitElement {
  @property({attribute: false})
  accessor processor!: MessageProcessor<LitComponentApi>;

  private subscriptions: Subscription[] = [];

  private subscribeToProcessor() {
    for (const sub of this.subscriptions) {
      sub.unsubscribe();
    }
    this.subscriptions = [];
    if (this.processor) {
      this.subscriptions.push(
        this.processor.onSurfaceCreated(() => this.requestUpdate()),
        this.processor.onSurfaceDeleted(() => this.requestUpdate()),
      );
    }
  }

  protected override willUpdate(changedProperties: PropertyValues<this>) {
    if (changedProperties.has('processor')) {
      this.subscribeToProcessor();
    }
  }

  override connectedCallback() {
    super.connectedCallback();
    if (this.processor && this.subscriptions.length === 0) {
      this.subscribeToProcessor();
    }
  }

  override disconnectedCallback() {
    for (const sub of this.subscriptions) {
      sub.unsubscribe();
    }
    this.subscriptions = [];
    super.disconnectedCallback();
  }

  override render() {
    const surfaces = this.processor ? Array.from(this.processor.getSurfaces().values()) : [];
    return html`
      ${repeat(
        surfaces,
        surface => surface.id,
        surface => html`<a2ui-surface .surface=${surface}></a2ui-surface>`,
      )}
    `;
  }
}
```



#### Angular



```ts
import {ChangeDetectionStrategy, Component, DestroyRef, inject, signal} from '@angular/core';
import {A2uiRendererService, SurfaceComponent} from '@a2ui/angular';

@Component({
  selector: 'app-agent-surfaces',
  standalone: true,
  imports: [SurfaceComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @for (surfaceId of surfaceIds(); track surfaceId) {
      <a2ui-v09-surface [surfaceId]="surfaceId" />
    }
  `,
})
export class AgentSurfacesComponent {
  private readonly renderer = inject(A2uiRendererService);
  private readonly destroyRef = inject(DestroyRef);

  readonly surfaceIds = signal<string[]>(this.readSurfaceIds());

  constructor() {
    const sync = () => this.surfaceIds.set(this.readSurfaceIds());
    const createdSub = this.renderer.surfaceGroup.onSurfaceCreated.subscribe(sync);
    const deletedSub = this.renderer.surfaceGroup.onSurfaceDeleted.subscribe(sync);
    this.destroyRef.onDestroy(() => {
      createdSub.unsubscribe();
      deletedSub.unsubscribe();
    });
  }

  private readSurfaceIds(): string[] {
    return Array.from(this.renderer.surfaceGroup.surfacesMap.keys());
  }
}
```



> **注意**
  在 `@a2ui/angular` 中，`SurfaceComponent` 目前对 A2UI `v1.0` 界面面使用 `<a2ui-v09-surface>` 选择器（跟踪于 [#4009](https://github.com/a2ui-project/a2ui/issues/4009)）。`@a2ui/angular/v0_8` 中不带版本号的 `<a2ui-surface>` 选择器仅属于旧版 `v0.8` 渲染器。

#### SwiftUI



```swift
import A2UICore
import A2UISwiftUI
import SwiftUI

struct AgentSurfacesView: View {
  @ObservedObject var surfaceGroup: SurfaceGroupModel
  let catalogs: [Catalog<ComponentImplementation>]

  var body: some View {
    ScrollView {
      VStack(alignment: .leading, spacing: 16) {
        ForEach(surfaceGroup.surfacesMap.keys.sorted(), id: \.self) { surfaceID in
          if let viewModel = surfaceGroup.surfacesMap[surfaceID] {
            Surface(viewModel: viewModel, catalogs: catalogs)
          }
        }
      }
      .padding()
    }
  }
}
```



#### Jetpack Compose



```kotlin
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.material3.a2ui.A2uiSurface
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle

@Composable
fun AgentSurfacesScreen(viewModel: AgentSessionViewModel, modifier: Modifier = Modifier) {
    val surfaces by viewModel.a2uiSurfaces.collectAsStateWithLifecycle()

    Column(
        modifier = modifier.fillMaxWidth(),
        verticalArrangement = Arrangement.spacedBy(16.dp),
    ) {
        surfaces.forEach { surface ->
            key(surface.id) {
                A2uiSurface(surfaceModel = surface)
            }
        }
    }
}
```



---

## 步骤 4：连接传输并处理操作

向你的会话控制器或服务添加入站和出站传输方法，将传入的 JSON 载荷解码为 `MessageProcessor`，并将解析后的 [`action`](/concepts/messages/#action) 消息发送回你的智能体。A2UI 与传输无关，因此这些方法可以通过 HTTP 响应、服务器发送事件（SSE）、WebSocket、[A2A](/specification/v1.0-a2ui-extension-specification/) 或 [MCP](/guides/mcp-overview/) 交换消息。

#### Flutter



```dart
void onTransportChunk(String rawJson) {
  final Object? decoded = jsonDecode(rawJson);
  processor.processMessages(decoded);
}

void sendToAgent(Map<String, Object?> wireMessage) {
  sendOverTransport(wireMessage);
}
```



#### React



```ts
async onTransportChunk(rawJson: string): Promise<void> {
  const payload = JSON.parse(rawJson);
  await this.processor.processMessagesAsync(payload);
}

async sendToAgent(wireMessage: unknown): Promise<void> {
  const response = await fetch('/api/agent', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({message: wireMessage}),
  });
  if (!response.ok) return;
  const body = (await response.text()).trim();
  if (body) {
    await this.onTransportChunk(body);
  }
}
```



#### Lit



```ts
async onTransportChunk(rawJson: string): Promise<void> {
  const payload = JSON.parse(rawJson);
  await this.processor.processMessagesAsync(payload);
}

async sendToAgent(wireMessage: unknown): Promise<void> {
  const response = await fetch('/api/agent', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({message: wireMessage}),
  });
  if (!response.ok) return;
  const body = (await response.text()).trim();
  if (body) {
    await this.onTransportChunk(body);
  }
}
```



#### Angular



```ts
import {Injectable, inject} from '@angular/core';
import {A2uiRendererService} from '@a2ui/angular';

@Injectable({providedIn: 'root'})
export class AgentSessionService {
  private readonly renderer = inject(A2uiRendererService);

  async onTransportChunk(rawJson: string): Promise<void> {
    const payload = JSON.parse(rawJson);
    await this.renderer.processMessagesAsync(payload);
  }

  async sendToAgent(wireMessage: unknown): Promise<void> {
    const response = await fetch('/api/agent', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({message: wireMessage}),
    });
    if (!response.ok) return;
    const body = (await response.text()).trim();
    if (body) {
      await this.onTransportChunk(body);
    }
  }
}
```



#### SwiftUI



```swift
import A2UICore
import Foundation
import OrderedJSON

extension A2UISessionController {
  func onTransportChunk(_ rawData: Data) throws {
    let payload = try JSONValue.parse(rawData)
    processor.process(payload: payload)
  }

  func sendToAgent(message: RendererToAgentMessage) throws {
    let messageData = try JSONEncoder().encode(message)
    let envelope: JSONValue = [
      "message": try JSONValue.parse(messageData),
    ]
    sendOverTransport(try JSONEncoder().encode(envelope))
  }
}
```



#### Jetpack Compose

由于 `1.0.0-alpha02` 面向 A2UI `v0.9.1`，`A2uiMessageParser` 每次调用期望一个 `"version": "v0.9"`（或 `"v0.9.1"`）JSON 消息对象，而不是 JSON 数组，使用 `https://a2ui.org/specification/v0_9/catalogs/basic/catalog.json` 和 `{"path": "..."}` 数据绑定，并且出站信封将 `"version"` 设置为 `"v0.9"`：



```kotlin
import androidx.a2ui.model.protocol.A2uiClientErrorMessage
import androidx.a2ui.model.protocol.A2uiClientEventMessage
import androidx.a2ui.model.protocol.A2uiClientToServerMessage
import java.time.Instant

// Pass one JSON message object per call, not a JSON array.
fun onTransportMessage(rawJsonObject: String) {
    processor.processInput(parser, rawJsonObject)
}

private fun handleOutboundEvent(event: A2uiClientToServerMessage) {
    when (event) {
        is A2uiClientEventMessage -> {
            val wireMessage = mapOf(
                "version" to "v0.9",
                "action" to mapOf(
                    "name" to event.type,
                    "surfaceId" to event.surfaceId,
                    "sourceComponentId" to event.componentId,
                    "timestamp" to Instant.ofEpochMilli(event.timestamp).toString(),
                    "context" to event.context,
                ),
            )
            sendOverTransport(wireMessage)
        }
        is A2uiClientErrorMessage -> {
            val wireError = mapOf(
                "version" to "v0.9",
                "error" to mapOf(
                    "code" to event.code,
                    "surfaceId" to event.surfaceId,
                    "message" to event.message,
                ) + event.context,
            )
            sendOverTransport(wireError)
        }
    }
}

private fun sendOverTransport(message: Map<String, Any?>) {
    // POST mapOf("message" to message) to your agent endpoint and pass each
    // incoming JSON message object back to onTransportMessage(...).
}
```



<details>
<summary>传输格式：智能体到渲染器的消息</summary>

智能体发送 [`createSurface`](/concepts/messages/#createsurface)，随后发送增量的 [`updateComponents`](/concepts/messages/#updatecomponents) 和 [`updateDataModel`](/concepts/messages/#updatedatamodel) 消息，并使用 [`deleteSurface`](/concepts/messages/#deletesurface) 移除已完成的界面面：

#### v1.0



```json
[
  {
    "version": "1.0",
    "createSurface": {
      "surfaceId": "order_summary",
      "catalogId": "https://a2ui.org/specification/v1_0/catalogs/basic/catalog.json"
    }
  },
  {
    "version": "1.0",
    "updateComponents": {
      "surfaceId": "order_summary",
      "components": [
        {"id": "root", "component": "Card", "child": "col"},
        {"id": "col", "component": "Column", "children": ["headline", "confirm_btn"]},
        {"id": "headline", "component": "Text", "text": {"@path": "/summaryText"}},
        {
          "id": "confirm_btn",
          "component": "Button",
          "child": "confirm_label",
          "action": {
            "event": {"name": "confirm_order", "context": {"orderId": {"@path": "/orderId"}}}
          }
        },
        {"id": "confirm_label", "component": "Text", "text": "Confirm order"}
      ]
    }
  },
  {
    "version": "1.0",
    "updateDataModel": {
      "surfaceId": "order_summary",
      "path": "/",
      "value": {"orderId": "ORD-4821", "summaryText": "2 items ready for pickup"}
    }
  }
]
```



#### v0.9.1



```json
[
  {
    "version": "v0.9",
    "createSurface": {
      "surfaceId": "order_summary",
      "catalogId": "https://a2ui.org/specification/v0_9/catalogs/basic/catalog.json"
    }
  },
  {
    "version": "v0.9",
    "updateComponents": {
      "surfaceId": "order_summary",
      "components": [
        {"id": "root", "component": "Card", "child": "col"},
        {"id": "col", "component": "Column", "children": ["headline", "confirm_btn"]},
        {"id": "headline", "component": "Text", "text": {"path": "/summaryText"}},
        {
          "id": "confirm_btn",
          "component": "Button",
          "child": "confirm_label",
          "action": {
            "event": {"name": "confirm_order", "context": {"orderId": {"path": "/orderId"}}}
          }
        },
        {"id": "confirm_label", "component": "Text", "text": "Confirm order"}
      ]
    }
  },
  {
    "version": "v0.9",
    "updateDataModel": {
      "surfaceId": "order_summary",
      "path": "/",
      "value": {"orderId": "ORD-4821", "summaryText": "2 items ready for pickup"}
    }
  }
]
```



</details>

<details>
<summary>传输格式：出站操作消息</summary>

当用户点击 **确认订单** 时，`MessageProcessor` 针对界面面 `DataModel` 解析 `context` 绑定，并将 `action` 消息传递给 `sendToAgent`：

#### v1.0



```json
{
  "version": "1.0",
  "action": {
    "name": "confirm_order",
    "surfaceId": "order_summary",
    "sourceComponentId": "confirm_btn",
    "timestamp": "2026-05-01T18:30:00.000Z",
    "context": {
      "orderId": "ORD-4821"
    }
  }
}
```



#### v0.9.1



```json
{
  "version": "v0.9",
  "action": {
    "name": "confirm_order",
    "surfaceId": "order_summary",
    "sourceComponentId": "confirm_btn",
    "timestamp": "2026-05-01T18:30:00.000Z",
    "context": {
      "orderId": "ORD-4821"
    }
  }
}
```



</details>

---

## 步骤 5：在应用入口点连接所有内容

在应用入口点实例化你的会话控制器或服务，并将其 `MessageProcessor` 传递给[步骤 3](#step-3-mount-surface-views) 中的界面面容器视图。共享此会话可将用户提示和双向智能体消息连接到已渲染的界面面：

#### Flutter



```dart
import 'package:flutter/material.dart';

import 'agent_session.dart';
import 'agent_surfaces_view.dart';

void main() {
  late final AgentSession session;
  session = AgentSession(
    sendOverTransport: (message) {
      // POST {'message': message} to your agent endpoint and pass each incoming
      // JSON payload back to session.onTransportChunk(chunk).
    },
  );

  runApp(
    MaterialApp(
      home: Scaffold(
        body: AgentSurfacesView(processor: session.processor),
        floatingActionButton: FloatingActionButton(
          onPressed: () {
            // Start an agent turn and pass each incoming JSON payload to
            // session.onTransportChunk(chunk).
          },
          child: const Icon(Icons.send),
        ),
      ),
    ),
  );
}
```



#### React



```tsx
import {useState} from 'react';

import {AgentSurfaces} from './AgentSurfaces';
import {AgentSession} from './agent-session';

export function App() {
  const [session] = useState(() => new AgentSession());

  async function startPrompt(prompt: string) {
    const response = await fetch('/api/agent', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({prompt}),
    });
    if (!response.ok) return;
    const body = (await response.text()).trim();
    if (body) {
      await session.onTransportChunk(body);
    }
  }

  return (
    <main>
      <button type="button" onClick={() => void startPrompt('Show my order summary')}>
        Ask Agent
      </button>
      <AgentSurfaces processor={session.processor} />
    </main>
  );
}
```



#### Lit



```ts
import {LitElement, html} from 'lit';
import {customElement} from 'lit/decorators.js';

import {AgentSession} from './agent-session.js';
import './agent-surfaces.js';

@customElement('my-app')
export class MyAppElement extends LitElement {
  private readonly session = new AgentSession();

  private async startPrompt(prompt: string) {
    const response = await fetch('/api/agent', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({prompt}),
    });
    if (!response.ok) return;
    const body = (await response.text()).trim();
    if (body) {
      await this.session.onTransportChunk(body);
    }
  }

  override render() {
    return html`
      <button type="button" @click=${() => void this.startPrompt('Show my order summary')}>
        Ask Agent
      </button>
      <agent-surfaces .processor=${this.session.processor}></agent-surfaces>
    `;
  }
}
```



#### Angular



```ts
import {ChangeDetectionStrategy, Component, inject} from '@angular/core';
import {bootstrapApplication} from '@angular/platform-browser';

import {AgentSessionService} from './app/agent-session.service';
import {AgentSurfacesComponent} from './app/agent-surfaces.component';
import {appConfig} from './app/app.config';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [AgentSurfacesComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button type="button" (click)="startPrompt('Show my order summary')">Ask Agent</button>
    <app-agent-surfaces />
  `,
})
export class AppComponent {
  private readonly session = inject(AgentSessionService);

  async startPrompt(prompt: string): Promise<void> {
    const response = await fetch('/api/agent', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({prompt}),
    });
    if (!response.ok) return;
    const body = (await response.text()).trim();
    if (body) {
      await this.session.onTransportChunk(body);
    }
  }
}

bootstrapApplication(AppComponent, appConfig).catch(err => console.error(err));
```



#### SwiftUI



```swift
import Foundation
import OrderedJSON
import SwiftUI

@main
struct MyApp: App {
  @StateObject private var session = A2UISessionController { outboundBytes in
    // POST outboundBytes to your agent endpoint and pass incoming payloads back to
    // session.onTransportChunk(_:)
    _ = outboundBytes
  }

  var body: some Scene {
    WindowGroup {
      VStack {
        Button("Ask Agent") {
          Task {
            let requestBody: JSONValue = [
              "prompt": "Show my order summary",
            ]
            _ = try JSONEncoder().encode(requestBody)
            // Send encoded requestBody over URLSession and pass each response payload to:
            // try session.onTransportChunk(chunkData)
          }
        }
        AgentSurfacesView(
          surfaceGroup: session.processor.surfaceGroupModel,
          catalogs: session.catalogs
        )
      }
    }
  }
}
```



#### Jetpack Compose



```kotlin
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.viewModels
import androidx.compose.foundation.layout.Column
import androidx.compose.material3.Button
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text

class MainActivity : ComponentActivity() {
    private val sessionViewModel: AgentSessionViewModel by viewModels()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            MaterialTheme {
                Column {
                    Button(
                        onClick = {
                            // Start an agent turn and pass each incoming JSON message object to
                            // sessionViewModel.onTransportMessage(jsonObject).
                        },
                    ) {
                        Text("Ask Agent")
                    }
                    AgentSurfacesScreen(viewModel = sessionViewModel)
                }
            }
        }
    }
}
```



---

## 其他步骤### 在 Web 上自定义 Basic Catalog 主题令牌

在 `:root` 或容器元素上覆盖 `--a2ui-*` CSS 自定义属性以匹配你的应用程序主题，或应用 `.a2ui-dark` 和 `.a2ui-light` 类来锁定配色方案。在[步骤 2](#step-2-initialize-messageprocessor)中调用 `injectBasicCatalogStyles()` 会将默认样式表采用到 `document.adoptedStyleSheets` 中（并在服务端渲染期间不执行任何操作）：



```css
:root {
  --a2ui-color-primary: #0f766e;
  --a2ui-color-on-primary: #ffffff;
  --a2ui-color-background: #ffffff;
  --a2ui-color-surface: #f8fafc;
  --a2ui-color-on-background: #0f172a;
  --a2ui-font-family-title: 'Plus Jakarta Sans', system-ui, sans-serif;
  font-family: 'Plus Jakarta Sans', system-ui, sans-serif;
}
```



在 React 中，[步骤 2](#step-2-initialize-messageprocessor)中的 `setMarkdownRenderer(renderMarkdown)` 会配置内置 Basic catalog 的 `Text` 元素；如果你的自定义 React catalog 组件调用了 `useMarkdownRenderer()`，还需使用来自 `@a2ui/react` 的 `<MarkdownContext.Provider value={renderMarkdown}>` 包裹你的组件树。

### 声明渲染器能力

在 `MessageProcessor` 上调用 `getRendererCapabilities()`，并将结果附加到出站传输[元数据](/concepts/messages/#metadata)的 `a2uiRendererCapabilities` 下，以便智能体了解你的客户端支持哪些组件目录和协议版本。如果你的团队同时拥有智能体和客户端应用，且组件目录集合固定，可以跳过运行时协商，直接在智能体上指定这些组件目录。当智能体已持有匹配的 `catalogId` 模式时，在生产环境中将 `includeInlineCatalogs` 保持为其默认值 `false`；仅在原型设计阶段、智能体接受客户端提供的内联模式时，才将其设置为 `true`。

#### Flutter



```dart
Map<String, Object?> buildCapabilitiesMetadata() {
  final capabilities = processor
      .getRendererCapabilities(
        const CapabilitiesOptions(
          versions: [A2uiProtocolVersion.v1_0],
          includeInlineCatalogs: false, // Optional (default: false)
        ),
      )
      .toJson();

  return {
    'a2uiRendererCapabilities': capabilities,
  };
}
```



#### React



```ts
buildCapabilitiesMetadata() {
  return {
    a2uiRendererCapabilities: this.processor.getRendererCapabilities({
      versions: ['1.0'],
      includeInlineCatalogs: false, // Optional (default: false)
    }),
  };
}
```



#### Lit



```ts
buildCapabilitiesMetadata() {
  return {
    a2uiRendererCapabilities: this.processor.getRendererCapabilities({
      versions: ['1.0'],
      includeInlineCatalogs: false, // Optional (default: false)
    }),
  };
}
```



#### Angular



```ts
buildCapabilitiesMetadata() {
  return {
    a2uiRendererCapabilities: this.renderer.processor.getRendererCapabilities({
      versions: ['1.0'],
      includeInlineCatalogs: false, // Optional (default: false)
    }),
  };
}
```



#### SwiftUI



```swift
import A2UICore
import OrderedJSON

extension A2UISessionController {
  func buildCapabilitiesMetadata() throws -> JSONValue {
    let capabilities = try processor.getRendererCapabilities(
      options: MessageProcessor.CapabilitiesOptions(
        versions: [.v10],
        includeInlineCatalogs: false // Optional (default: false)
      )
    )
    return [
      "a2uiRendererCapabilities": capabilities,
    ]
  }
}
```



#### Jetpack Compose

由于 `1.0.0-alpha02` 面向 A2UI `v0.9.1`，能力在 `a2uiClientCapabilities` 下声明。此版本仅发送 `"v0.9"` 条目，不包含下方线格式中显示的 `"v0.9.1"` 条目：



```kotlin
import androidx.a2ui.model.protocol.A2uiClientCapabilities

val capabilities = A2uiClientCapabilities(
    supportedCatalogIds = listOf(basicCatalog.id),
    inlineCatalogs = emptyList(), // Optional (default: emptyList())
)

fun buildCapabilitiesMetadata(): Map<String, Map<String, Any?>> {
    // Returns mapOf("a2uiClientCapabilities" to mapOf("v0.9" to mapOf("supportedCatalogIds" to listOf(...))))
    return capabilities.toPayloadMap()
}
```



<details>
<summary>线格式：渲染器能力元数据</summary>

`buildCapabilitiesMetadata()` 会生成下方的传输元数据信封（在 `v1.0` 中为 `"1.0"`；在 `v0.9.1` 中，模式要求 `"v0.9.1"`，并可选包含 `"v0.9"` 条目以实现双版本兼容，不过上方的 Jetpack Compose `1.0.0-alpha02` 仅发出 `"v0.9"`）：

#### v1.0



```json
{
  "metadata": {
    "a2uiRendererCapabilities": {
      "1.0": {
        "supportedCatalogIds": ["https://a2ui.org/specification/v1_0/catalogs/basic/catalog.json"]
      }
    }
  }
}
```



#### v0.9.1



```json
{
  "metadata": {
    "a2uiClientCapabilities": {
      "v0.9.1": {
        "supportedCatalogIds": ["https://a2ui.org/specification/v0_9/catalogs/basic/catalog.json"]
      },
      "v0.9": {
        "supportedCatalogIds": ["https://a2ui.org/specification/v0_9/catalogs/basic/catalog.json"]
      }
    }
  }
}
```



</details>

### 同步客户端数据模型并转发 RPC

在 `MessageProcessor` 上调用 `getRendererDataModel()`，并将返回的快照附加到出站传输元数据的 `a2uiRendererDataModel` 下，与 `action` 消息和用户提示一并发送。`MessageProcessor` 会返回使用 `"sendDataModel": true` 创建的活跃界面面的数据模型，例如多字段表单，其中本地输入编辑会更新客户端 `DataModel` 而不会触发单独的操作事件。

如果你的组件目录使用 v1.0 远程智能体函数（[`callAgentFunction`](/concepts/messages/#callagentfunction-v10-only)）或智能体发起的客户端调用（[`callRendererFunction`](/concepts/messages/#callrendererfunction-v10-only)），请将 `outboundListener` 传递给 `MessageProcessor`（Angular 中为 `processorOptions.outboundListener`），以通过 `sendToAgent` 转发这些信封。若要将格式错误的传入载荷作为结构化 [`error`](/specification/v1.0/schemas/#renderer_to_agent.json/properties/error) 消息报告回智能体，而不是抛出异常，请设置 `reportErrorsOnly: true`（在 Web 上配合 `errorHandler`，或在 Flutter 上配合 `outboundListener`；SwiftUI 和 Jetpack Compose 已在 `outboundListener` 和 `outboundEvents` 上发出验证错误）。

#### Flutter



```dart
Map<String, Object?> buildDataModelMetadata() {
  final dataModel = processor.getRendererDataModel();
  return {
    if (dataModel != null) 'a2uiRendererDataModel': dataModel,
  };
}
```



#### React



```ts
buildDataModelMetadata(): Record<string, unknown> {
  const dataModel = this.processor.getRendererDataModel();
  return dataModel !== undefined ? {a2uiRendererDataModel: dataModel} : {};
}
```



#### Lit



```ts
buildDataModelMetadata(): Record<string, unknown> {
  const dataModel = this.processor.getRendererDataModel();
  return dataModel !== undefined ? {a2uiRendererDataModel: dataModel} : {};
}
```



#### Angular



```ts
buildDataModelMetadata(): Record<string, unknown> {
  const dataModel = this.renderer.processor.getRendererDataModel();
  return dataModel !== undefined ? {a2uiRendererDataModel: dataModel} : {};
}
```



#### SwiftUI



```swift
import A2UICore
import OrderedJSON

extension A2UISessionController {
  func buildDataModelMetadata() throws -> JSONValue {
    if let dataModel = try processor.getRendererDataModel() {
      return [
        "a2uiRendererDataModel": dataModel,
      ]
    }
    return [:]
  }
}
```



#### Jetpack Compose

由于 `1.0.0-alpha02` 面向 A2UI `v0.9.1`，`A2uiClientEventMessage.clientDataModel` 会为 `sendDataModel = true` 界面面自动填充，并附加在 `a2uiClientDataModel` 下：



```kotlin
val metadata = buildMap<String, Any?> {
    event.clientDataModel?.let {
        put(
            "a2uiClientDataModel",
            mapOf("version" to "v0.9", "surfaces" to it.surfaces),
        )
    }
}
```



<details>
<summary>线格式：带数据模型元数据的出站操作</summary>

当用户在 `"sendDataModel": true` 界面面上触发操作时，将 `buildDataModelMetadata()` 与 `message` 一并附加会生成下方的传输信封：

#### v1.0



```json
{
  "message": {
    "version": "1.0",
    "action": {
      "name": "confirm_order",
      "surfaceId": "order_summary",
      "sourceComponentId": "confirm_btn",
      "timestamp": "2026-05-01T18:30:00.000Z",
      "context": {
        "orderId": "ORD-4821"
      }
    }
  },
  "metadata": {
    "a2uiRendererDataModel": {
      "version": "1.0",
      "surfaces": {
        "order_summary": {
          "orderId": "ORD-4821",
          "summaryText": "2 items ready for pickup"
        }
      }
    }
  }
}
```



#### v0.9.1



```json
{
  "message": {
    "version": "v0.9",
    "action": {
      "name": "confirm_order",
      "surfaceId": "order_summary",
      "sourceComponentId": "confirm_btn",
      "timestamp": "2026-05-01T18:30:00.000Z",
      "context": {
        "orderId": "ORD-4821"
      }
    }
  },
  "metadata": {
    "a2uiClientDataModel": {
      "version": "v0.9",
      "surfaces": {
        "order_summary": {
          "orderId": "ORD-4821",
          "summaryText": "2 items ready for pickup"
        }
      }
    }
  }
}
```



</details>