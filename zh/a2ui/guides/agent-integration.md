# 如何将 A2UI 集成到智能体中

> 将 A2UI UI 生成集成到 TypeScript、Python 和 Dart 智能体中的分步指南。

规范 URL：https://a2ui.org/guides/agent-integration/

使用 [Agent SDK](/concepts/sdks/#agent-sdk) 将 A2UI 集成到[智能体](/concepts/glossary/#agent)中，以向客户端流式传输经过验证的交互式[界面面](/concepts/glossary/#surface)，并在多轮对话中响应用户操作。

关于客户端一侧，请参阅[如何将 A2UI 集成到客户端](/guides/client-integration/)。如果你的智能体和渲染器位于同一个二进制文件或代码库中，请合并两份指南，跳过传输步骤，并将消息直接从智能体输出传入渲染管线（Agent SDK 和 Renderer SDK 共享相同的 [Core SDK](/concepts/sdks/#core-sdk) 数据结构）。要注册内置[基础组件目录](/specification/v1.0-basic-catalog-implementation-guide/#basic_catalog.json)之外的自定义组件，请参阅[如何定义组件目录](/guides/defining-a-catalog/)；关于推理格式之间的权衡，请参阅[推理格式](/concepts/inference-formats/)。Agent SDK 可用于 TypeScript、Python 和 Dart，而 Swift 和 Kotlin 面向客户端渲染（见 [SDK](/concepts/sdks/#agent-sdk)）。

---

## 第 1 步：安装依赖

安装适用于你所使用语言的 Agent SDK 和 Core SDK 包：

#### TypeScript



```bash
npm install @a2ui/agent @a2ui/web_core
```



#### Python



```bash
pip install a2ui-agent-sdk
```



#### Dart



```bash
dart pub add a2ui_agent a2ui_core
```



---

## 第 2 步：初始化 A2UI 生成器

创建一个共享的[生成器](/concepts/glossary/#a2uigenerator)，使用你的组件[目录](/concepts/glossary/#catalog)、你选择的[推理格式](/concepts/inference-formats/)以及用于跨轮次跟踪活动界面面状态的会话映射进行配置。

以下步骤使用一个示例性的 `OrderAgentService` 类，它代表你应用程序自身的领域服务，而不是 A2UI SDK 类。在启动时注册内置的 `v1.0` [基础组件目录](/specification/v1.0-basic-catalog-implementation-guide/#basic_catalog.json)（以及任何[自定义领域目录](/guides/defining-a-catalog/)），并注入一个模型流式回调，使该服务与任何特定的 LLM 客户端或传输方式保持解耦。生成器还会配置推理格式：Express（`ExpressFormatFactory`）是默认格式，它指示模型输出紧凑的 `<a2ui>` 块，这些块会被编译为经过验证的 A2UI 消息，也可以替换为其他格式，例如 Direct JSON（见[推理格式](/concepts/inference-formats/)）：

#### TypeScript



```typescript
import {
  A2uiGenerator,
  type AgentToRendererMessage,
  CatalogConfig,
  ExpressFormatFactory,
  RendererState,
  type RendererToAgentMessage,
  RendererToAgentMessageProcessor,
} from '@a2ui/agent';
import {basicCatalog} from '@a2ui/web_core/v1_0';

export type ModelStreamFn = (
  sessionId: string,
  systemPrompt: string,
  userMessage: string,
) => AsyncIterable<string>;

export class OrderAgentService {
  readonly catalogs = [
    basicCatalog,
    // Add custom domain catalogs here (see /guides/defining-a-catalog/).
  ];
  readonly generator = new A2uiGenerator(
    this.catalogs.map(catalog => new CatalogConfig(catalog)),
    undefined, // Optional few-shot examples in A2UI JSON (decompiled into the active format).
    new ExpressFormatFactory(), // Default; swap to change inference format.
  );
  private readonly sessions = new Map<string, RendererState>();

  constructor(private readonly callModel: ModelStreamFn) {}
}
```



#### Python



```python
from __future__ import annotations

from collections.abc import AsyncIterable, Callable
import json
import logging

from a2ui.core.basic_catalog import BasicCatalog
from a2ui.core.schema import AgentToRendererMessage, ProtocolVersion
from a2ui.inference_formats import ExpressFormatFactory
from a2ui.parser import A2uiPart
from a2ui.processor import A2uiGenerator, CatalogConfig
from a2ui.rpc import (
    A2uiRendererActionMessage,
    RendererToAgentMessageInput,
    RendererToAgentMessageProcessor,
)
from a2ui.utils import RendererState

logger = logging.getLogger(__name__)
ModelStreamFn = Callable[[str, str, str], AsyncIterable[str]]

class OrderAgentService:

  def __init__(self, call_model: ModelStreamFn) -> None:
    self._call_model = call_model
    self.catalogs = [
        BasicCatalog(ProtocolVersion.V1_0),
        # Add custom domain catalogs here (see /guides/defining-a-catalog/).
    ]
    self.generator = A2uiGenerator(
        catalogs=[CatalogConfig(catalog=c) for c in self.catalogs],
        inference_format_factory=ExpressFormatFactory(),  # Default; swap to change inference format.
    )
    self.sessions: dict[str, RendererState] = {}
```



#### Dart



```dart
import 'dart:convert';
import 'dart:io';

import 'package:a2ui_agent/a2ui_agent.dart';
import 'package:a2ui_core/a2ui_core.dart';

typedef ModelStreamFn = Stream<String> Function(
  String sessionId,
  String systemPrompt,
  String userMessage,
);

class OrderAgentService {
  OrderAgentService(this._callModel);

  final ModelStreamFn _callModel;
  final List<CatalogApi> catalogs = [
    BasicCatalog.v1_0(),
    // Add custom domain catalogs here (see /guides/defining-a-catalog/).
  ];
  late final A2uiGenerator generator = A2uiGenerator(
    catalogs: [for (final catalog in catalogs) CatalogConfig(catalog)],
    inferenceFormatFactory:
        const ExpressFormatFactory(), // Default; swap to change inference format.
  );
  final Map<String, RendererState> _sessions = {};
}
```



---

## 第 3 步：构建系统提示词并流式传输 A2UI 消息

在每个对话轮次中，为会话生成 A2UI 系统提示词指令，并通过请求处理器流式传输语言模型的 token 输出，以发出经过验证的 A2UI 消息。

查找或初始化会话的渲染器状态，为已注册的目录创建一个请求处理器（或在为外部客户端提供服务时按请求[协商客户端能力](#negotiate-client-capabilities)）并绑定到该状态，然后将其生成的提示词片段追加到智能体的角色指令中。在跨轮次复用会话状态时，指示模型在修改现有界面面时传入 `update=true`（`surface("id", update=true)`），以便后续轮次就地更新活动界面面，而不是尝试重新创建它。如果每个聊天轮次都创建一个独立的界面面，则省略会话状态，使每个响应都从空状态开始验证。

当 token 从语言模型到达时，将每个块送入处理器的流中，并在生成完成时关闭流。流片段携带对话性文本（`text` 部分，在下面的仅 UI 生成器中省略）或 A2UI 载荷：流读取器会在 token 到达时增量地关闭诸如 `text` 之类的部分字符串属性，更新会话状态，并在 Core SDK `AgentToRendererMessage` 结构（[`createSurface`](/concepts/messages/#createsurface)、[`updateComponents`](/concepts/messages/#updatecomponents)、[`updateDataModel`](/concepts/messages/#updatedatamodel) 和 [`deleteSurface`](/concepts/messages/#deletesurface)）就绪时立即产出它们：

#### TypeScript



```typescript
async *runTurn(
  sessionId: string,
  userMessage: string,
): AsyncGenerator<AgentToRendererMessage> {
  let state = this.sessions.get(sessionId);
  if (!state) {
    state = new RendererState(this.catalogs);
    this.sessions.set(sessionId, state);
  }

  const processor = this.generator.createProcessor(
    // Synthesize rendererCapabilities from registered catalogs (see #negotiate-client-capabilities for external clients):
    {'1.0': {supportedCatalogIds: this.catalogs.map(c => c.id)}},
    undefined, // Optional per-turn inferenceFormatFactory override.
    {state},
  );
  const systemPrompt = [
    'You are an order assistant. Show order details in an interactive card.',
    'Give each new surface a unique surfaceId, or call surface("id", update=true) when updating an existing surface.',
    processor.promptSnippet,
  ].join('\n\n');

  const stream = processor.openStream();
  for await (const chunk of this.callModel(sessionId, systemPrompt, userMessage)) {
    for (const part of stream.feed(chunk)) {
      if (part.type === 'a2ui') {
        yield* part.a2ui;
      }
    }
  }
  for (const part of stream.close()) {
    if (part.type === 'a2ui') {
      yield* part.a2ui;
    }
  }
}
```



#### Python



```python
async def run_turn(
    self, session_id: str, user_message: str
) -> AsyncIterable[AgentToRendererMessage]:
  state = self.sessions.get(session_id)
  if state is None:
    state = RendererState(self.catalogs)
    self.sessions[session_id] = state

  processor = self.generator.create_processor(
      {"1.0": {"supportedCatalogIds": [c.catalog_id for c in self.catalogs]}},
      state=state,
  )
  system_prompt = (
      "You are an order assistant. Show order details in an interactive card.\n"
      'Give each new surface a unique surfaceId, or call surface("id", update=true) '
      "when updating an existing surface.\n\n"
      f"{processor.prompt_snippet}"
  )

  stream = processor.open_stream()
  async for chunk in self._call_model(session_id, system_prompt, user_message):
    for part in stream.feed(chunk):
      if isinstance(part, A2uiPart):
        for message in part.a2ui:
          yield message
  for part in stream.close():
    if isinstance(part, A2uiPart):
      for message in part.a2ui:
        yield message
```



#### Dart



```dart
Stream<AgentToRendererMessage> runTurn(
  String sessionId,
  String userMessage,
) async* {
  final state = _sessions.putIfAbsent(
    sessionId,
    () => RendererState(catalogs),
  );

  final processor = generator.createProcessor(
    A2uiRendererCapabilities.forCatalogIds(
      [for (final catalog in catalogs) catalog.id],
      version: A2uiProtocolVersion.v1_0,
    ),
    state: state,
  );
  final systemPrompt =
      'You are an order assistant. Show order details in an interactive card.\n'
      'Give each new surface a unique surfaceId, or call surface("id", update=true) '
      'when updating an existing surface.\n\n'
      '${processor.promptSnippet}';

  final stream = processor.openStream();
  await for (final chunk in _callModel(sessionId, systemPrompt, userMessage)) {
    for (final part in stream.feed(chunk)) {
      if (part is A2uiPart) {
        yield* Stream.fromIterable(part.a2ui);
      }
    }
  }
  for (final part in stream.close()) {
    if (part is A2uiPart) {
      yield* Stream.fromIterable(part.a2ui);
    }
  }
}
```



<details>
<summary>线格式：出站智能体到渲染器消息</summary>

该流将模型的输出编译为标准 A2UI 线消息（`agent_to_renderer.json` 位于 `v1.0` 中，`server_to_client.json` 位于 `v0.9.1` 中）。在 `v1.0` 中，`createSurface` 直接嵌入初始的 `components` 和 `dataModel`，并使用 `{"@path": "..."}` 绑定动态值；而 `v0.9.1` 发送单独的 `updateComponents` 和 `updateDataModel` 信封，并使用 `{"path": "..."}` 绑定路径：

#### v1.0



```json
[
  {
    "version": "1.0",
    "createSurface": {
      "surfaceId": "order_summary",
      "catalogId": "https://a2ui.org/specification/v1_0/catalogs/basic/catalog.json",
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
      ],
      "dataModel": {
        "orderId": "ORD-4821",
        "summaryText": "2 items ready for pickup"
      }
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

---

## 第 4 步：处理来自渲染器的消息

使用 `RendererToAgentMessageProcessor` 处理来自客户端渲染器的传入 A2UI 消息，在用户操作时提示模型，并用确定性逻辑处理其他消息。

在传输边界处将纯文本输入与 A2UI [`renderer_to_agent`](/concepts/messages/#renderer-to-agent-messages) 消息分开：文本消息始终通过你的轮次运行器直接提示模型，而 A2UI 消息则经过你的渲染器消息处理器。在 `RendererToAgentMessageProcessor` 上注册一个操作回调，将 [`action`](/concepts/messages/#action) 事件转发给轮次运行器，同时由确定性逻辑处理 [`callAgentFunction`](/concepts/messages/#callagentfunction-v10-only) RPC（见[注册智能体托管的函数](#register-agent-hosted-functions)）和客户端 [`error`](/specification/v1.0/schemas/#renderer_to_agent.json/properties/error) 报告：

#### TypeScript



```typescript
async *handleRendererMessage(
  sessionId: string,
  message: RendererToAgentMessage | Record<string, unknown>,
): AsyncGenerator<AgentToRendererMessage> {
  let modelTurn: AsyncIterable<AgentToRendererMessage> | undefined;
  const processor = new RendererToAgentMessageProcessor({
    catalogs: this.catalogs,
    onAction: actionMessage => {
      modelTurn = this.runTurn(sessionId, JSON.stringify(actionMessage));
    },
    onError: errorMessage => {
      console.error('Renderer error:', errorMessage.error);
    },
  });

  const result = await processor.processMessage(message);
  yield* result.replies;
  if (modelTurn) {
    yield* modelTurn;
  }
}
```



#### Python



```python
async def handle_renderer_message(
    self, session_id: str, message: RendererToAgentMessageInput
) -> AsyncIterable[AgentToRendererMessage]:
  model_turn: AsyncIterable[AgentToRendererMessage] | None = None

  def on_action(action_message: A2uiRendererActionMessage) -> None:
    nonlocal model_turn
    payload = action_message.model_dump(by_alias=True, exclude_unset=True)
    model_turn = self.run_turn(session_id, json.dumps(payload))

  processor = RendererToAgentMessageProcessor(
      self.catalogs,
      on_action=on_action,
      on_error=lambda err: logger.error("Renderer error: %s", err.error),
  )
  result = await processor.process_message(message)
  for reply in result.replies:
    yield reply
  if model_turn is not None:
    async for update in model_turn:
      yield update
```



#### Dart



```dart
Stream<AgentToRendererMessage> handleRendererMessage(
  String sessionId,
  Object message,
) async* {
  Stream<AgentToRendererMessage>? modelTurn;
  final processor = RendererToAgentMessageProcessor(
    catalogs: catalogs,
    onAction: (actionMessage) {
      modelTurn = runTurn(sessionId, jsonEncode(actionMessage.toJson()));
    },
    onError: (errorMessage) {
      stderr.writeln('Renderer error: ${errorMessage.error.message}');
    },
  );

  final result = await processor.processMessage(message);
  yield* Stream.fromIterable(result.replies);
  if (modelTurn case final turn?) {
    yield* turn;
  }
}
```



<details>
<summary>线格式：入站操作消息</summary>

当用户点击 **Confirm order** 时，客户端会针对其本地[数据模型](/concepts/glossary/#data-model)解析 `context` 绑定，并发送下面的 `action` 消息（`"version": "1.0"` 位于 `v1.0` 中，`"version": "v0.9"` 位于 `v0.9.1` 中）。`RendererToAgentMessageProcessor` 处理 `v1.0` 信封；为 `v0.9.1` 客户端提供服务的智能体会将 `action` 载荷直接传递给轮次运行器：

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

---## 第 5 步：连接到传输通道

将你的智能体服务连接到应用程序用于与客户端交换消息的传输通道，或者在同一个进程中运行时，直接将消息传递给本地渲染器。

A2UI 与传输方式无关：智能体可以通过 Server-Sent Events (SSE)、WebSockets、HTTP 流式响应、gRPC，或标准化的智能体协议（如 [AG-UI](#ag-ui-and-copilotkit)、[A2A](#a2a-protocol) 和 [MCP](/guides/mcp-overview/)，详见[连接到智能体框架和传输通道](#connect-to-agent-frameworks-and-transports)）来交换 JSON 信封。无论选择哪种传输方式，都要将纯文本消息与 A2UI 消息分开：将文本提示直接传递给轮次运行器，将 A2UI 信封传递给渲染器消息处理器，并将每个发出的 `AgentToRendererMessage` 序列化到你的出站通道上。

下面的示例按照 `sessionId` 将 `OrderAgentService` 接入流式 LLM 聊天会话，并通过一个最小的 HTTP SSE 端点（`POST /api/agent`）对外暴露：

#### TypeScript



```bash
npm install @google/genai
```





```typescript
import {createServer, type IncomingMessage, type ServerResponse} from 'node:http';

import {type Chat, GoogleGenAI} from '@google/genai';

import {OrderAgentService} from './order-agent.js';

interface AgentRequestBody {
  sessionId?: string;
  prompt?: string;
  message?: Record<string, unknown>;
}

async function readJson(req: IncomingMessage): Promise<AgentRequestBody> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8')) as AgentRequestBody;
}

// Example using @google/genai; substitute any streaming LLM SDK.
const ai = new GoogleGenAI({apiKey: process.env.GEMINI_API_KEY});
const chats = new Map<string, Chat>();

async function* callModelStream(
  sessionId: string,
  systemPrompt: string,
  userMessage: string,
): AsyncGenerator<string> {
  let chat = chats.get(sessionId);
  if (!chat) {
    chat = ai.chats.create({model: 'gemini-2.5-flash'});
    chats.set(sessionId, chat);
  }
  const response = await chat.sendMessageStream({
    message: userMessage,
    config: {systemInstruction: systemPrompt},
  });
  for await (const chunk of response) {
    if (chunk.text) {
      yield chunk.text;
    }
  }
}

const agentService = new OrderAgentService(callModelStream);

createServer(async (req: IncomingMessage, res: ServerResponse) => {
  if (req.method !== 'POST' || req.url !== '/api/agent') {
    res.writeHead(404).end();
    return;
  }

  try {
    const body = await readJson(req);
    const sessionId = body.sessionId ?? 'default';
    const events = body.message
      ? agentService.handleRendererMessage(sessionId, body.message)
      : agentService.runTurn(sessionId, body.prompt ?? 'Show my order summary');

    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    });

    for await (const msg of events) {
      res.write(`data: ${JSON.stringify(msg)}\n\n`);
    }
  } catch (err) {
    if (!res.headersSent) {
      res.writeHead(500, {'Content-Type': 'application/json'});
      res.write(JSON.stringify({error: String(err)}));
    }
  } finally {
    res.end();
  }
}).listen(8080);
```



#### Python



```bash
pip install fastapi uvicorn google-genai
```





```python
from __future__ import annotations

from collections.abc import AsyncIterable
import json

from fastapi import FastAPI, Request
from fastapi.responses import StreamingResponse
from google import genai
from google.genai import types
from google.genai.chats import AsyncChat

from order_agent import OrderAgentService

# Example using google-genai; substitute any streaming LLM SDK.
ai = genai.Client()
chats: dict[str, AsyncChat] = {}

async def call_model_stream(
    session_id: str, system_prompt: str, user_message: str
) -> AsyncIterable[str]:
  chat = chats.get(session_id)
  if chat is None:
    chat = ai.aio.chats.create(model="gemini-2.5-flash")
    chats[session_id] = chat
  stream = await chat.send_message_stream(
      user_message,
      config=types.GenerateContentConfig(system_instruction=system_prompt),
  )
  async for chunk in stream:
    if chunk.text:
      yield chunk.text

app = FastAPI()
agent_service = OrderAgentService(call_model_stream)

# Run with: uvicorn server:app --port 8080
@app.post("/api/agent")
async def handle_agent(request: Request):
  body = await request.json()
  session_id = body.get("sessionId", "default")
  events = (
      agent_service.handle_renderer_message(session_id, body["message"])
      if body.get("message") is not None
      else agent_service.run_turn(
          session_id, body.get("prompt", "Show my order summary")
      )
  )

  async def event_stream() -> AsyncIterable[str]:
    async for msg in events:
      payload = msg.model_dump(by_alias=True, exclude_unset=True)
      yield f"data: {json.dumps(payload)}\n\n"

  return StreamingResponse(event_stream(), media_type="text/event-stream")
```



#### Dart



```bash
dart pub add dartantic_ai
```





```dart
import 'dart:convert';
import 'dart:io';

import 'package:dartantic_ai/dartantic_ai.dart' as dartantic;

import 'package:my_agent/order_agent.dart';

// Example using package:dartantic_ai; substitute any streaming LLM SDK.
final llm = dartantic.Agent.forProvider(
  dartantic.GoogleProvider(apiKey: Platform.environment['GEMINI_API_KEY']!),
  chatModelName: 'gemini-2.5-flash',
);
final histories = <String, List<dartantic.ChatMessage>>{};

Stream<String> callModelStream(
  String sessionId,
  String systemPrompt,
  String userMessage,
) async* {
  final history = histories.putIfAbsent(
    sessionId,
    () => [dartantic.ChatMessage.system(systemPrompt)],
  );
  history[0] = dartantic.ChatMessage.system(systemPrompt);
  final reply = StringBuffer();
  await for (final result in llm.sendStream(userMessage, history: history)) {
    if (result.output.isNotEmpty) {
      reply.write(result.output);
      yield result.output;
    }
  }
  history
    ..add(dartantic.ChatMessage.user(userMessage))
    ..add(dartantic.ChatMessage.model(reply.toString()));
}

Future<void> main() async {
  final agentService = OrderAgentService(callModelStream);
  final server = await HttpServer.bind(InternetAddress.loopbackIPv4, 8080);

  server.listen((HttpRequest req) async {
    if (req.method != 'POST' || req.uri.path != '/api/agent') {
      req.response.statusCode = HttpStatus.notFound;
      await req.response.close();
      return;
    }

    try {
      final rawBody = await utf8.decoder.bind(req).join();
      final body = (jsonDecode(rawBody) as Map).cast<String, Object?>();
      final sessionId = (body['sessionId'] as String?) ?? 'default';
      final message = (body['message'] as Map?)?.cast<String, Object?>();
      final events = message != null
          ? agentService.handleRendererMessage(sessionId, message)
          : agentService.runTurn(
              sessionId,
              (body['prompt'] as String?) ?? 'Show my order summary',
            );

      req.response
        ..statusCode = HttpStatus.ok
        ..bufferOutput = false
        ..headers.set('Content-Type', 'text/event-stream')
        ..headers.set('Cache-Control', 'no-cache');

      await for (final msg in events) {
        req.response.write('data: ${jsonEncode(msg.toJson())}\n\n');
      }
    } catch (err) {
      if (req.response.headers.contentType == null) {
        req.response
          ..statusCode = HttpStatus.internalServerError
          ..write(jsonEncode({'error': '$err'}));
      }
    } finally {
      await req.response.close();
    }
  });
}
```



---

## 其他步骤

### 协商客户端能力

当你的智能体服务于外部客户端，或服务于多个具有不同组件集的应用发布版本时，按请求协商启用的组件目录。

如果你的团队同时拥有智能体和客户端应用，直接按[第 3 步](#step-3-build-the-system-prompt-and-stream-a2ui-messages)中所述定位到已知的组件目录，可以避免运行时的能力传递。否则，请在生成器上注册智能体支持的所有组件目录，在每个请求中读取 `metadata.a2uiRendererCapabilities`（对于 `v0.9.1` 客户端则读取 `metadata.a2uiClientCapabilities`），并验证协商后的处理器能够接受现有会话状态，以防调用方的[组件目录](/concepts/catalogs/#catalog-negotiation-and-multi-catalog-surfaces)发生了变化。在 TypeScript 和 Python 中，单个生成器上的所有组件目录必须针对相同的协议版本，因此在同时服务于 `v1.0` 和 `v0.9.1` 客户端时，需要维护一个单独的 `v0.9` 生成器（Dart 会自动对混合版本的组件目录进行分组）：

#### TypeScript



```typescript
// Add `type A2uiRequestProcessor` and `type RendererCapabilities` to the Step 2 import.
prepareNegotiatedTurn(
  sessionId: string,
  capabilitiesPayload?: Record<string, RendererCapabilities>,
): {processor: A2uiRequestProcessor; state: RendererState; systemPrompt: string} {
  const capabilities: Record<string, RendererCapabilities> = capabilitiesPayload ?? {
    '1.0': {supportedCatalogIds: this.catalogs.map(c => c.id)},
  };

  const probe = this.generator.createProcessor(capabilities);
  let state = this.sessions.get(sessionId);
  if (!state || !probe.acceptsState(state)) {
    state = probe.createState();
    this.sessions.set(sessionId, state);
  }

  const processor = this.generator.createProcessor(
    capabilities,
    undefined, // Optional per-turn inferenceFormatFactory override.
    {state},
  );
  const systemPrompt = [
    'You are an order assistant. Show order details in an interactive card.',
    'Give each new surface a unique surfaceId, or call surface("id", update=true) when updating an existing surface.',
    processor.promptSnippet,
  ].join('\n\n');

  return {processor, state, systemPrompt};
}
```



#### Python



```python
# Add `from typing import Any` and `A2uiRequestProcessor` (from `a2ui.processor`) to Step 2 imports.
def prepare_negotiated_turn(
    self,
    session_id: str,
    capabilities_payload: dict[str, Any] | None = None,
) -> tuple[A2uiRequestProcessor, RendererState, str]:
  capabilities = capabilities_payload or {
      "1.0": {"supportedCatalogIds": [c.catalog_id for c in self.catalogs]}
  }

  probe = self.generator.create_processor(capabilities)
  state = self.sessions.get(session_id)
  if state is None or not probe.accepts_state(state):
    state = probe.create_state()
    self.sessions[session_id] = state

  processor = self.generator.create_processor(capabilities, state=state)
  system_prompt = (
      "You are an order assistant. Show order details in an interactive card.\n"
      'Give each new surface a unique surfaceId, or call surface("id", update=true) '
      "when updating an existing surface.\n\n"
      f"{processor.prompt_snippet}"
  )
  return processor, state, system_prompt
```



#### Dart



```dart
({
  A2uiRequestProcessor processor,
  RendererState state,
  String systemPrompt,
}) prepareNegotiatedTurn(
  String sessionId, {
  Map<String, Object?>? capabilitiesPayload,
}) {
  final capabilities = capabilitiesPayload != null
      ? A2uiRendererCapabilities.fromJson(capabilitiesPayload)
      : A2uiRendererCapabilities.forCatalogIds(
          [for (final catalog in catalogs) catalog.id],
          version: A2uiProtocolVersion.v1_0,
        );

  final probe = generator.createProcessor(capabilities);
  RendererState? state = _sessions[sessionId];
  if (state == null || !probe.acceptsState(state)) {
    state = probe.createState();
    _sessions[sessionId] = state;
  }

  final processor = generator.createProcessor(capabilities, state: state);
  final systemPrompt =
      'You are an order assistant. Show order details in an interactive card.\n'
      'Give each new surface a unique surfaceId, or call surface("id", update=true) '
      'when updating an existing surface.\n\n'
      '${processor.promptSnippet}';

  return (processor: processor, state: state, systemPrompt: systemPrompt);
}
```



<details>
<summary>线格式：入站渲染器能力元数据</summary>

客户端渲染器在传输[元数据](/concepts/messages/#metadata)中附加其支持的[能力](/concepts/glossary/#capabilities)（在 `v1.0` 中位于 `"1.0"` 下的 `a2uiRendererCapabilities`，或在 `v0.9.1` 中位于 `"v0.9.1"` 下的 `a2uiClientCapabilities`；当与仅读取 `"v0.9"` 的智能体（例如 `@a2ui/agent` 和 Dart `readRendererCapabilities`）通信时，客户端还应同时包含一个 `"v0.9"` 条目与 `"v0.9.1"`，否则这些智能体将找不到任何能力）：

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

### 注册智能体托管的函数

将 `AgentFunction` 处理器附加到你的组件目录，以执行确定性的服务端操作，而无需 LLM 往返。

对于确定性的后端工作（例如数据库更新、定价规则或订单查询），请使用 `AgentFunction`，而不是根据 `action` 事件名称进行分支判断。在[第 4 步](#step-4-process-messages-from-the-renderer)中将组件目录传递给 `A2uiGenerator` 和 `RendererToAgentMessageProcessor` 之前，先将智能体函数附加到该组件目录；传入的 [`callAgentFunction`](/concepts/messages/#callagentfunction-v10-only) 消息（仅限 `v1.0`）会根据函数模式验证参数，并自动返回一个 [`agentFunctionResponse`](/concepts/messages/#agentfunctionresponse-v10-only)：

#### TypeScript



```typescript
import {AgentFunction, RendererToAgentMessageProcessor} from '@a2ui/agent';
import {basicCatalog} from '@a2ui/web_core/v1_0';

export const pickupEtaFn = new AgentFunction({
  name: 'lookupPickupEta',
  description: 'Looks up the pickup window for an order.',
  returnType: 'object',
  schema: {
    type: 'object',
    properties: {orderId: {type: 'string'}},
    required: ['orderId'],
  },
  handler: args => ({
    orderId: String(args.orderId ?? 'unknown'),
    eta: 'Today, 5:30 PM',
  }),
});

export const agentCatalog = basicCatalog.copyWith({
  agentFunctions: [pickupEtaFn],
});
export const rendererMessages = new RendererToAgentMessageProcessor({
  catalogs: [agentCatalog],
});
```



#### Python



```python
from a2ui.core import AgentFunction
from a2ui.core.basic_catalog import BasicCatalog
from a2ui.core.schema import ProtocolVersion
from a2ui.rpc import RendererToAgentMessageProcessor

pickup_eta_fn = AgentFunction(
    "lookupPickupEta",
    description="Looks up the pickup window for an order.",
    return_type="object",
    schema={
        "type": "object",
        "properties": {"orderId": {"type": "string"}},
        "required": ["orderId"],
    },
    handler=lambda args: {
        "orderId": args["orderId"],
        "eta": "Today, 5:30 PM",
    },
)

agent_catalog = BasicCatalog(ProtocolVersion.V1_0).copy_with(
    agent_functions=[pickup_eta_fn]
)
renderer_messages = RendererToAgentMessageProcessor([agent_catalog])
```



#### Dart



```bash
dart pub add json_schema_builder
```





```dart
import 'package:a2ui_agent/a2ui_agent.dart';
import 'package:a2ui_core/a2ui_core.dart';
import 'package:json_schema_builder/json_schema_builder.dart';

final pickupEtaFn = AgentFunction(
  name: 'lookupPickupEta',
  description: 'Looks up the pickup window for an order.',
  returnType: A2uiReturnType.object,
  argumentSchema: Schema.fromMap({
    'type': 'object',
    'properties': {
      'orderId': {'type': 'string'},
    },
    'required': ['orderId'],
  }),
  handler: (args, _) => <String, Object?>{
    'orderId': args['orderId'] ?? 'unknown',
    'eta': 'Today, 5:30 PM',
  },
);

final basic = BasicCatalog.v1_0();
// Widen the function type parameter to FunctionApi before attaching AgentFunctions:
final CatalogApi agentCatalog = basic
    .withFunctions<FunctionApi>(basic.functions.values)
    .copyWith(agentFunctions: [pickupEtaFn]);
final rendererMessages = RendererToAgentMessageProcessor(
  catalogs: [agentCatalog],
);
```



<details>
<summary>线格式：callAgentFunction 和 agentFunctionResponse</summary>

当客户端在 `v1.0` 中调用智能体托管的函数时，它会发送 [`callAgentFunction`](/concepts/messages/#callagentfunction-v10-only) 并等待相关联的 [`agentFunctionResponse`](/concepts/messages/#agentfunctionresponse-v10-only)：



```json
{
  "version": "1.0",
  "callAgentFunction": {
    "surfaceId": "order_summary",
    "functionCallId": "call_01",
    "callFunction": {
      "@call": "lookupPickupEta",
      "catalogId": "https://a2ui.org/specification/v1_0/catalogs/basic/catalog.json",
      "args": {
        "orderId": "ORD-4821"
      }
    }
  }
}
```





```json
{
  "version": "1.0",
  "agentFunctionResponse": {
    "functionCallId": "call_01",
    "value": {
      "orderId": "ORD-4821",
      "eta": "Today, 5:30 PM"
    }
  }
}
```



</details>

### 调用渲染器端函数

使用 `RendererFunctionCalls` 通过持久双工连接从智能体调用已授权的客户端函数。

在 WebSockets 等全双工传输方式上，`RendererFunctionCalls` 会为那些 `allowedCallers` 允许智能体调用的组件目录函数（`rendererOrAgent` 或 `agentOnly`）构建 [`callRendererFunction`](/concepts/messages/#callrendererfunction-v10-only) 消息（仅限 `v1.0`）。给定一个声明了带有 `allowedCallers: "rendererOrAgent"` 的 `readViewportWidth` 的自定义组件目录（`customCatalog` / `custom_catalog`），将 `resolve` 接入 `RendererToAgentMessageProcessor`，以便传入的 [`rendererFunctionResponse`](/concepts/messages/#rendererfunctionresponse-v10-only) 消息能够完成挂起的 promise 或 future：

#### TypeScript



```typescript
import {
  type AgentToRendererMessage,
  RendererFunctionCalls,
  RendererToAgentMessageProcessor,
} from '@a2ui/agent';

const rendererCalls = new RendererFunctionCalls({catalogs: [customCatalog]});
const rendererMessages = new RendererToAgentMessageProcessor({
  catalogs: [customCatalog],
  onRendererFunctionResponse: msg => rendererCalls.resolve(msg),
});

async function fetchViewportWidth(
  sendToClient: (msg: AgentToRendererMessage) => void,
): Promise<unknown> {
  const [callMsg, pendingValue] = rendererCalls.call({
    catalogId: customCatalog.id,
    name: 'readViewportWidth',
  });
  sendToClient(callMsg);
  return await pendingValue;
}
```



#### Python



```python
from collections.abc import Awaitable, Callable
from typing import Any

from a2ui.rpc import RendererFunctionCalls, RendererToAgentMessageProcessor

renderer_calls = RendererFunctionCalls(catalogs=[custom_catalog])
renderer_messages = RendererToAgentMessageProcessor(
    [custom_catalog],
    on_renderer_function_response=renderer_calls.resolve,
)

async def fetch_viewport_width(
    send_to_client: Callable[[dict[str, Any]], Awaitable[None]],
) -> Any:
  call_msg, pending_value = renderer_calls.call(
      catalog_id=custom_catalog.catalog_id,
      name="readViewportWidth",
  )
  await send_to_client(call_msg.model_dump(by_alias=True, exclude_unset=True))
  return await pending_value
```



#### Dart



```dart
import 'package:a2ui_agent/a2ui_agent.dart';

final rendererCalls = RendererFunctionCalls(catalogs: [customCatalog]);
final rendererMessages = RendererToAgentMessageProcessor(
  catalogs: [customCatalog],
  onRendererFunctionResponse: rendererCalls.resolve,
);

Future<Object?> fetchViewportWidth(
  void Function(Map<String, Object?>) sendToClient,
) async {
  final (callMsg, pendingValue) = rendererCalls.call(
    catalogId: customCatalog.id,
    name: 'readViewportWidth',
  );
  sendToClient(callMsg.toJson());
  return await pendingValue;
}
```



### 读取同步的客户端数据模型

当界面面以 [`sendDataModel: true`](/concepts/data-binding/#senddatamodel-true) 创建时，读取附加在传输元数据中的界面面数据模型。

双向输入组件会修改客户端的本地[数据模型](/concepts/glossary/#data-model)，而不会在每次按键时发送线消息。当界面面设置 `sendDataModel: true` 时，渲染器会在其发送给智能体的每条消息上附加该界面面的完整数据模型，位于 `metadata.a2uiRendererDataModel.surfaces[surfaceId]` 下（在 `v0.9.1` 中为 `metadata.a2uiClientDataModel.surfaces[surfaceId]`）：

#### TypeScript



```typescript
export function readSyncedSurfaceData(
  surfaceId: string,
  metadata?: Record<string, unknown>,
): Record<string, unknown> {
  const dm = (metadata?.a2uiRendererDataModel ?? metadata?.a2uiClientDataModel) as
    | {surfaces?: Record<string, Record<string, unknown>>}
    | undefined;
  return dm?.surfaces?.[surfaceId] ?? {};
}
```



#### Python



```python
from typing import Any

def read_synced_surface_data(
    surface_id: str, metadata: dict[str, Any] | None = None
) -> dict[str, Any]:
  dm = (metadata or {}).get("a2uiRendererDataModel") or (metadata or {}).get(
      "a2uiClientDataModel", {}
  )
  return dm.get("surfaces", {}).get(surface_id, {})
```



#### Dart



```dart
Map<String, Object?> readSyncedSurfaceData(
  String surfaceId, [
  Map<String, Object?>? metadata,
]) {
  final rawDm =
      metadata?['a2uiRendererDataModel'] ?? metadata?['a2uiClientDataModel'];
  final surfaces = ((rawDm as Map?)?['surfaces'] as Map?)?.cast<String, Object?>();
  return (surfaces?[surfaceId] as Map?)?.cast<String, Object?>() ?? const {};
}
```



<details>
<summary>线格式：同步的数据模型元数据</summary>

下面是一个入站 [`action`](/concepts/messages/#action) 请求，附带同步的数据模型元数据（在 `v1.0` 中为 `a2uiRendererDataModel`，在 `v0.9.1` 中为 `a2uiClientDataModel`）：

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



</details>### 非流式生成与验证重试

当你希望进行原子验证和干净状态重试，而不是渐进式流式传输时，请在发送消息之前缓冲完整的模型响应。

在[步骤 3](#step-3-build-the-system-prompt-and-stream-a2ui-messages)中，`openStream()`（Python 中为 `open_stream()`）会在 token 到达时增量验证组件模式和界面面拓扑。由于流式块失败时渐进式消息已经到达客户端，流中途恢复意味着刷新 `err.partialResults`（Python 中为 `err.partial_results`）、在同一 `RendererState` 上打开新的 `openStream()`，并选择就地修复现有界面面（`surface("id", update=true)`）或在重新生成前发送 `deleteSurface`。

当你的智能体使用缓冲（非流式）LLM 调用时，将完整的模型文本传递给 `parseResponse`（Python 中为 `parse_response`）。如果某个块发明了未知组件、省略了 `root`，或留下了悬空的子 ID，`parseResponse` 会回滚 `RendererState` 并抛出 `A2uiError`，以便你在重试轮次中将失败的输出和错误消息传回模型：

#### TypeScript



```typescript
import {A2uiError, type A2uiRequestProcessor, type AgentToRendererMessage} from '@a2ui/agent';

export async function generateValidatedTurn(
  processor: A2uiRequestProcessor,
  userPrompt: string,
  callLlm: (prompt: string) => Promise<string>,
  maxRetries = 2,
): Promise<AgentToRendererMessage[]> {
  let prompt = userPrompt;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const rawText = await callLlm(prompt);
    try {
      const parts = processor.parseResponse(rawText);
      const messages: AgentToRendererMessage[] = [];
      for (const part of parts) {
        if (part.type === 'a2ui') {
          messages.push(...part.a2ui);
        }
      }
      return messages;
    } catch (err) {
      if (!(err instanceof A2uiError) || attempt === maxRetries) {
        throw err;
      }
      prompt = [
        userPrompt,
        `Your previous response:\n${rawText}`,
        `Validation failed: ${err.message}`,
        'Fix the A2UI output so every component and ID matches the catalog.',
      ].join('\n\n');
    }
  }
  return [];
}
```



#### Python



```python
from collections.abc import Awaitable, Callable

from a2ui.core import A2uiError
from a2ui.core.schema import AgentToRendererMessage
from a2ui.parser import A2uiPart
from a2ui.processor import A2uiRequestProcessor

async def generate_validated_turn(
    processor: A2uiRequestProcessor,
    user_prompt: str,
    call_llm: Callable[[str], Awaitable[str]],
    max_retries: int = 2,
) -> list[AgentToRendererMessage]:
  prompt = user_prompt
  for attempt in range(max_retries + 1):
    raw_text = await call_llm(prompt)
    try:
      parts = processor.parse_response(raw_text)
      return [
          msg
          for part in parts
          if isinstance(part, A2uiPart)
          for msg in part.a2ui
      ]
    except A2uiError as err:
      if attempt == max_retries:
        raise
      prompt = (
          f"{user_prompt}\n\n"
          f"Your previous response:\n{raw_text}\n\n"
          f"Validation failed: {err}\n"
          "Fix the A2UI output so every component and ID matches the catalog."
      )
  return []
```



#### Dart



```dart
import 'package:a2ui_agent/a2ui_agent.dart';
import 'package:a2ui_core/a2ui_core.dart';

Future<List<AgentToRendererMessage>> generateValidatedTurn(
  A2uiRequestProcessor processor,
  String userPrompt,
  Future<String> Function(String prompt) callLlm, {
  int maxRetries = 2,
}) async {
  var prompt = userPrompt;
  for (var attempt = 0; attempt <= maxRetries; attempt++) {
    final rawText = await callLlm(prompt);
    try {
      final parts = processor.parseResponse(rawText);
      return [
        for (final part in parts)
          if (part is A2uiPart) ...part.a2ui,
      ];
    } on A2uiError catch (err) {
      if (attempt == maxRetries) rethrow;
      prompt = '$userPrompt\n\n'
          'Your previous response:\n$rawText\n\n'
          'Validation failed: $err\n'
          'Fix the A2UI output so every component and ID matches the catalog.';
    }
  }
  return const [];
}
```



### 解析仅 JSON 的模型输出

默认情况下，解析器会在模型文本中的标签之间查找 A2UI 块。如果整个响应是一个没有标签的块，请将 `wrapped: false`（Python 中为 `wrapped=False`）传递给 `parseResponse` 或 `openStream`。当你使用 `DirectJsonFormatFactory`（参见[自定义组件目录、示例和推理格式](#customize-catalogs-examples-and-inference-formats)）并开启模型的仅 JSON 输出模式（例如 Gemini 中的 `responseMimeType: "application/json"`）时，就是这种情况。此时响应是一个 A2UI 消息的 JSON 列表：

#### TypeScript



```typescript
const parts = processor.parseResponse(rawText, {wrapped: false});
```



#### Python



```python
parts = processor.parse_response(raw_text, wrapped=False)
```



#### Dart



```dart
final parts = processor.parseResponse(rawText, wrapped: false);
```



未包装的响应没有周围文本，因此它返回的每个部分都是 A2UI 部分。

### 自定义组件目录、示例和推理格式

在生成器上裁剪大型组件目录、附加少样本 A2UI JSON 示例，或自定义推理格式选项，以引导布局质量并减小提示大小。

将组件或函数裁剪转换器附加到 `CatalogConfig`，以仅暴露工作流所需的部件，并将规范的 A2UI JSON 示例轮次传递给 `A2uiGenerator`，它会根据协商的组件目录验证这些示例，并将其反编译为活动的推理格式（例如 Express 中的 `<a2ui>` 块）。你还可以向 `ExpressFormatFactory` 传递选项，或在模型于 `<a2ui-json>` 标签内输出原始 JSON 时切换到 `DirectJsonFormatFactory`（参见[推理格式](/concepts/inference-formats/)）。在 Python 中，使用 `@macro` 和 `MacroExpander` 组合服务端组件模板，以便客户端无需发布新版本即可渲染新的复合布局（参见[使用宏](/guides/macros/)）：

#### TypeScript



```typescript
import {
  A2uiGenerator,
  type AgentToRendererMessage,
  CatalogConfig,
  ComponentPruningTransformer,
  DirectJsonFormatFactory,
  ExpressFormatFactory,
} from '@a2ui/agent';
import {basicCatalog} from '@a2ui/web_core/v1_0';

const exampleTurn: AgentToRendererMessage[] = [
  {
    version: '1.0',
    createSurface: {
      surfaceId: 'order_summary',
      catalogId: basicCatalog.id,
      components: [
        {id: 'root', component: 'Card', child: 'status'},
        {id: 'status', component: 'Text', text: 'Order ORD-4821 ready for pickup'},
      ],
    },
  },
];

export const formatFactory = new ExpressFormatFactory({
  surfaceId: 'order_summary',
  allowedMessages: ['createSurface', 'updateComponents', 'updateDataModel'],
});

// Or emit raw A2UI JSON inside <a2ui-json> tags:
export const jsonFormatFactory = new DirectJsonFormatFactory({
  progressiveKeys: ['text'],
});

export const prunedGenerator = new A2uiGenerator(
  [
    new CatalogConfig(basicCatalog, [
      new ComponentPruningTransformer(['Card', 'Column', 'Text', 'Button']),
    ]),
  ],
  {[basicCatalog.id]: exampleTurn},
  formatFactory,
);
```



#### Python



```python
from a2ui.catalog_transformers import ComponentPruningTransformer
from a2ui.core.basic_catalog import BasicCatalog
from a2ui.core.schema import ProtocolVersion
from a2ui.inference_formats import (
    DirectJsonFormatFactory,
    ExpressFormatFactory,
    to_message_models,
)
from a2ui.processor import A2uiGenerator, CatalogConfig

basic = BasicCatalog(ProtocolVersion.V1_0)

example_turn = to_message_models([
    {
        "version": "1.0",
        "createSurface": {
            "surfaceId": "order_summary",
            "catalogId": basic.catalog_id,
            "components": [
                {"id": "root", "component": "Card", "child": "status"},
                {
                    "id": "status",
                    "component": "Text",
                    "text": "Order ORD-4821 ready for pickup",
                },
            ],
        },
    },
])

format_factory = ExpressFormatFactory(
    allowed_messages=["createSurface", "updateComponents", "updateDataModel"],
    surface_id="order_summary",
)

# Or emit raw A2UI JSON inside <a2ui-json> tags:
json_format_factory = DirectJsonFormatFactory(progressive_keys={"text"})

pruned_generator = A2uiGenerator(
    catalogs=[
        CatalogConfig(
            catalog=basic,
            transformers=[
                ComponentPruningTransformer(["Card", "Column", "Text", "Button"])
            ],
        ),
    ],
    examples=[example_turn],
    inference_format_factory=format_factory,
)
```



#### Dart



```dart
import 'package:a2ui_agent/a2ui_agent.dart';
import 'package:a2ui_core/a2ui_core.dart';

final basic = BasicCatalog.v1_0();

final exampleTurn = [
  AgentToRendererMessage.fromJson({
    'version': '1.0',
    'createSurface': {
      'surfaceId': 'order_summary',
      'catalogId': basic.id,
      'components': [
        {'id': 'root', 'component': 'Card', 'child': 'status'},
        {
          'id': 'status',
          'component': 'Text',
          'text': 'Order ORD-4821 ready for pickup',
        },
      ],
    },
  }),
];

const formatFactory = ExpressFormatFactory(
  allowedMessages: ['createSurface', 'updateComponents', 'updateDataModel'],
);

// Or emit raw A2UI JSON inside <a2ui-json> tags:
const jsonFormatFactory = DirectJsonFormatFactory(progressiveKeys: {'text'});

final prunedGenerator = A2uiGenerator(
  catalogs: [
    CatalogConfig(
      basic,
      transformers: [
        ComponentPruningTransformer(['Card', 'Column', 'Text', 'Button']),
      ],
    ),
  ],
  examples: [exampleTurn],
  inferenceFormatFactory: formatFactory,
);
```



---

## 连接到智能体框架和传输层

将 A2UI 生成器和消息处理器接入标准智能体框架和协议，而不是编写自定义传输管道。要添加自定义推理格式、组件目录转换器、组件目录提供程序或独立扩展包，请参见[如何扩展 A2UI 智能体 SDK](/guides/extending-the-agent-sdk/)。

### Google ADK

使用 ADK 集成包来管理每会话请求处理器、注入 A2UI 提示指令而不与 ADK `{variable}` 状态模板冲突、暴露客户端 A2UI 工具集，并桥接 A2A 事件和函数 RPC：



```bash
pip install "a2ui-adk[a2a]"
```





```python
from google.adk.a2a.executor.a2a_agent_executor import A2aAgentExecutorConfig
from google.adk.agents import LlmAgent

from a2ui.adk import (
    A2uiEventConverter,
    A2uiInstruction,
    A2uiProcessorStore,
    SendA2uiToClientToolset,
    a2ui_rpc_callback,
)

processors = A2uiProcessorStore()

def active_catalogs(ctx):
  processor = processors.get(ctx)
  return processor.active_catalogs if processor else None

order_agent = LlmAgent(
    model="gemini-2.5-flash",
    name="order_agent",
    instruction=A2uiInstruction(
        "You help customers manage pickup orders in {store_city}.",
        a2ui_processor=processors.get,
        a2ui_enabled=processors.is_enabled,
    ),
    tools=[
        SendA2uiToClientToolset(
            a2ui_enabled=processors.is_enabled,
            a2ui_processor=processors.get,
        ),
    ],
    before_agent_callback=a2ui_rpc_callback(catalogs=active_catalogs),
)

executor_config = A2aAgentExecutorConfig(
    event_converter=A2uiEventConverter(a2ui_processor=processors.get),
)

# In your request executor before running the session:
# processors.set(session.id, processor if a2ui_active else None)
```



> **注意**
  ADK 会从会话状态中替换纯字符串指令里的 `{name}` 占位符。
  将 `processor.prompt_snippet` 拼接到原始 `LlmAgent.instruction` 字符串中会因 A2UI 花括号（例如 `${expression}` 或 `\p{XID_Start}`）而引发
  `KeyError`。请始终将指令包装在 `A2uiInstruction` 中，它会解析你自己的 `{store_city}` 模板变量，同时
  保持 A2UI 提示不变。

### A2A 协议

使用 A2A 集成包在你的智能体卡片上声明 A2UI 支持、按请求协商 [A2A 扩展规范](/specification/v1.0-a2ui-extension-specification/)、将 A2UI 消息作为 `application/a2ui+json` 数据部分流式传输，并响应入站函数 RPC：



```bash
pip install a2ui-a2a
```





```python
from a2a.server.agent_execution import AgentExecutor, RequestContext
from a2a.server.events import EventQueue
from a2a.types import AgentCapabilities, AgentCard

from a2ui.a2a import (
    create_a2ui_parts,
    get_a2ui_agent_extension,
    get_a2ui_messages,
    stream_response_to_parts,
    try_activate_a2ui_extension,
)
from a2ui.core.basic_catalog import BasicCatalog
from a2ui.core.schema import ProtocolVersion
from a2ui.rpc import RendererToAgentMessageProcessor

basic = BasicCatalog(ProtocolVersion.V1_0)

agent_card = AgentCard(
    name="Order Agent",
    description="Streams interactive order summaries with A2UI.",
    url="http://localhost:10002/",
    version="1.0.0",
    default_input_modes=["text/plain"],
    default_output_modes=["text/plain", "application/a2ui+json"],
    capabilities=AgentCapabilities(
        streaming=True,
        extensions=[
            get_a2ui_agent_extension(
                ProtocolVersion.V1_0,
                supported_catalog_ids=[basic.catalog_id],
            ),
        ],
    ),
    skills=[],
)

class OrderA2aExecutor(AgentExecutor):
  # Given a session processor lookup and an enqueue_parts(event_queue, parts) helper:
  async def execute(
      self, context: RequestContext, event_queue: EventQueue
  ) -> None:
    activated_version = try_activate_a2ui_extension(context, agent_card)
    if activated_version is None:
      return
    processor, token_stream = await self.prepare_session(context)
    inbound = (
        get_a2ui_messages(context.message)
        if context.message is not None
        and activated_version == ProtocolVersion.V1_0
        else []
    )
    rpc_processor = RendererToAgentMessageProcessor(processor.active_catalogs)
    results = [await rpc_processor.process_message(msg) for msg in inbound]
    if inbound and all(result.handled for result in results):
      rpc_reply_parts = create_a2ui_parts(
          [reply for result in results for reply in result.replies],
          version=activated_version,
      )
      if rpc_reply_parts:
        await enqueue_parts(event_queue, rpc_reply_parts)
      return

    async for a2a_part in stream_response_to_parts(
        processor.open_stream(), token_stream, activated_version
    ):
      await enqueue_parts(event_queue, [a2a_part])
```



### AG-UI 和 CopilotKit

在 `CopilotRuntime` 上启用 A2UI，以跨 Python 和 TypeScript 智能体后端通过 [AG-UI](https://docs.ag-ui.com/) 流式传输 A2UI 界面面。

当设置了 `injectA2UITool: true`（或前端提供组件目录）时，CopilotKit 会注入 A2UI 生成工具，并在包括 Google ADK（`ag_ui_adk`）、LangGraph（`CopilotKitMiddleware`）和 AWS Strands（`@ag-ui/aws-strands`）在内的集成中将工具调用和状态增量转换为 AG-UI 事件。有关运行时设置详情，请参见 [CopilotKit A2UI 文档](https://docs.copilotkit.ai/generative-ui/a2ui)：



```typescript
import {CopilotRuntime} from '@copilotkit/runtime';

const runtime = new CopilotRuntime({
  agents: {
    order_agent: myOrderAgent, // Your AG-UI compatible agent instance
  },
  a2ui: {
    injectA2UITool: true, // Optional (default: false)
  },
});
```



对于附加交互式 UI 资源（`ui://`）的模型上下文协议工具服务器，请参见[从 MCP 服务器提供 A2UI 布局](/guides/a2ui-over-mcp/)和 [MCP 集成概述](/guides/mcp-overview/)。