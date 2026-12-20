# 概览

> 客户端包概览

# AGUI.Client

AG-UI .NET 客户端 SDK 将 AG-UI 端点适配到标准 `Microsoft.Extensions.AI.IChatClient` 抽象。`AGUI.Client` 让 .NET 应用像调用其他聊天模型一样调用 AG-UI 服务器，无需引入新的智能体基类。

```bash theme={null}
dotnet add package AGUI.Client
```

> [!NOTE]
>
> 如果你已使用 `Microsoft.Extensions.AI`，AG-UI 服务器就是另一个
> `IChatClient`.

## AGUIChatClient

`AGUIChatClient` 是此包的主要类型。它封装 AG-UI HTTP+SSE 端点，并提供 `IChatClient` 的 `GetStreamingResponseAsync` 和 `GetResponseAsync`。

* [构造](https://docs.ag-ui.com/sdk/dotnet/client/chat-client.md#construction) — 使用 `HttpClient` 和端点或自定义传输层创建客户端
* [流式传输](https://docs.ag-ui.com/sdk/dotnet/client/chat-client.md#streaming-responses) — 以 `ChatResponseUpdate` 值的形式使用 AG-UI 事件
* [无状态行为](https://docs.ag-ui.com/sdk/dotnet/client/chat-client.md#statelessness-and-conversationid) — 每轮发送完整消息历史
* [线程连续性](https://docs.ag-ui.com/sdk/dotnet/client/chat-client.md#thread-continuity) — 维持同一线程或从上次运行创建分支
* [中断与审批](https://docs.ag-ui.com/sdk/dotnet/client/chat-client.md#interrupts-and-approvals) — 使用标准 MEAI 内容类型处理服务器暂停

> [card] [AGUIChatClient 参考](https://docs.ag-ui.com/sdk/dotnet/client/chat-client.md)
>
> 通过 Microsoft.Extensions.AI 的 IChatClient API 访问 AG-UI 端点

## 传输

客户端包包含一个小型传输抽象，用于发送 `RunAgentInput` 请求并接收 AG-UI 事件流。默认使用 HTTP POST 和服务器发送事件。测试或非 HTTP 环境可使用自定义传输层。

* [IAGUITransport](https://docs.ag-ui.com/sdk/dotnet/client/transport.md#iaguitransport) — `AGUIChatClient` 使用的传输接口
* [HTTP 传输](https://docs.ag-ui.com/sdk/dotnet/client/transport.md#http-transport) — 内置的 HTTP+SSE 行为
* [自定义传输](https://docs.ag-ui.com/sdk/dotnet/client/transport.md#custom-transports) — 接入内存传输或其他传输协议

> [card] [传输参考](https://docs.ag-ui.com/sdk/dotnet/client/transport.md)
>
> 了解 AG-UI 客户端传输契约和 HTTP 事件流

## 无状态设计

在 .NET 客户端看来，AG-UI 端点是无状态的。每次请求都发送完整消息历史，返回的 `ChatResponseUpdate` 对象不提供 `ConversationId`。通过对应 AG-UI 运行 ID 的 `ResponseId` 关联更新。可从 `RUN_STARTED` 事件或 `AdditionalProperties["agui_thread_id"]` 获取 AG-UI 线程 ID。

传输所用的协议类型见 [.NET 事件参考](https://docs.ag-ui.com/sdk/dotnet/abstractions/events.md)。

## 客户端验证

客户端测试确保 `Microsoft.Extensions.AI` 和 AG-UI 之间的转换正确。它们验证 `ChatMessage` 历史转换为 AG-UI 消息，`ChatOptions.Tools` 转换为 AG-UI 工具，调用方提供的 AG-UI 上下文、转发属性及恢复数据得到保留，`RUN_ERROR` 事件转换为 MEAI `ErrorContent` 更新。

这些测试还保障无状态会话契约。线程和运行标识符通过 AG-UI 字段保留，返回的更新清除 `ConversationId`，服务端工具调用标记为仅供参考，以防 .NET 客户端在本地执行。

```bash theme={null}
cd sdks/dotnet
dotnet test tests/AGUI.Client.UnitTests/
dotnet test tests/AGUI.CrossLanguage.IntegrationTests/
```


本文档使用开发者文档平台 [Mintlify](https://mintlify.com) 构建和托管。