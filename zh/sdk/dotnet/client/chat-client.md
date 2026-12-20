# AGUIChatClient

> 用于访问 AG-UI 端点的 IChatClient 实现

# AGUIChatClient

`AGUIChatClient` 是面向 AG-UI 的 `IChatClient` 实现。它将 `ChatMessage` 值和 `ChatOptions` 转换成 `RunAgentInput`，将该输入发送至 AG-UI 端点，再将返回的事件流转换为 `ChatResponseUpdate` 值。

```csharp theme={null}
using AGUI.Client;
using Microsoft.Extensions.AI;
```

> [!NOTE]
>
> .NET 客户端没有定义与 `AbstractAgent` 等价的类型。集成
> 入口为 `Microsoft.Extensions.AI.IChatClient`。

## 构造

通过 `AGUIChatClientOptions` 创建客户端。最简单的方式是用 `HttpClient` 和 AG-UI 端点 URL 构建内置 HTTP 传输层。

```csharp theme={null}
using AGUI.Client;
using Microsoft.Extensions.AI;

HttpClient httpClient = new();
IChatClient client = new AGUIChatClient(new(httpClient, "https://api.example.com/agent"));
```

`AGUIChatClient` 仅有一个构造函数，接收 `AGUIChatClientOptions`。

```csharp theme={null}
new AGUIChatClient(AGUIChatClientOptions options);
```

`AGUIChatClientOptions` 包含传输层及可选的序列化器设置。

```csharp theme={null}
public sealed class AGUIChatClientOptions
{
    public AGUIChatClientOptions();
    public AGUIChatClientOptions(HttpClient httpClient, string endpoint); // builds the HTTP transport
    public required IAGUITransport Transport { get; init; }
    public JsonSerializerOptions? JsonSerializerOptions { get; init; }
}
```

在测试中需要自定义传输层或使用其他传输协议时，直接设置 `Transport`。详见[传输](https://docs.ag-ui.com/sdk/dotnet/client/transport.md)。转换 MEAI 消息内容时也会使用已配置的 `JsonSerializerOptions`，包括 `AIContent.AdditionalProperties` 中的自定义 CLR 值。

## 流式响应

`GetStreamingResponseAsync` 将 AG-UI 输出以 MEAI `ChatResponseUpdate` 对象的形式流式传输。

```csharp theme={null}
using AGUI.Client;
using Microsoft.Extensions.AI;

using HttpClient httpClient = new();
IChatClient client = new AGUIChatClient(new(httpClient, "https://api.example.com/agent"));

List<ChatMessage> messages =
[
    new(ChatRole.User, "Explain AG-UI in one paragraph"),
];

await foreach (ChatResponseUpdate update in client.GetStreamingResponseAsync(
    messages,
    options: null,
    cancellationToken: CancellationToken.None))
{
    if (!string.IsNullOrEmpty(update.Text))
    {
        Console.Write(update.Text);
    }
}
```

客户端在内部将 AG-UI 事件流转回 `ChatResponseUpdate` 对象。文本事件变成文本增量，工具调用事件变成 MEAI 工具调用内容，生命周期事件仍可通过 `RawRepresentation` 访问。

## 非流式响应

客户端也实现了 `GetResponseAsync`，它读取流式响应并返回最终的 `ChatResponse`。

```csharp theme={null}
ChatResponse response = await client.GetResponseAsync(
    messages,
    cancellationToken: CancellationToken.None);

Console.WriteLine(response.Text);
```

## 无状态与 ConversationId

`AGUIChatClient` 是无状态的。它每轮都发送完整消息历史，返回的更新中不会提供 `ConversationId`。

这样设计是有意为之。在 `Microsoft.Extensions.AI` 中，非空 `ConversationId` 表示会话由服务管理。此时，智能体封装层可能在下一轮仅发送新增消息。与无状态 AG-UI 服务器通信时，这会截断历史记录。

请使用以下标识符。

* `ChatResponseUpdate.ResponseId` 是 AG-UI 运行 ID。
* `update.RawRepresentation as RunStartedEvent` 提供 `RUN_STARTED` 事件中的 AG-UI `ThreadId` 和 `RunId`。
* `RUN_STARTED` 更新中的 `update.AdditionalProperties["agui_thread_id"]` 还包含解析后的 AG-UI 线程 ID。

```csharp theme={null}
using AGUI.Abstractions;
using Microsoft.Extensions.AI;

static (string? ThreadId, string? RunId) GetAGUIIds(
    IEnumerable<ChatResponseUpdate> updates)
{
    RunStartedEvent? started = updates
        .Select(update => update.RawRepresentation)
        .OfType<RunStartedEvent>()
        .FirstOrDefault();

    return (started?.ThreadId, started?.RunId);
}
```

> [!WARNING]
>
> 不要将 `ConversationId` 用作 AG-UI 会话状态。每轮都发送完整的消息
> 历史，并使用 AG-UI 线程和运行 ID 关联传输的数据。

## 线程连续性

若要维持同一个 AG-UI 线程，请跨轮次复用同一 `ChatOptions` 实例。客户端将解析出的线程 ID 固定在该选项实例上，不设置 `ConversationId`。

需要明确延续或创建分支时，通过 `ChatOptions.RawRepresentationFactory` 设置 `RunAgentInput.ThreadId` 和 `RunAgentInput.ParentRunId`。这是 AG-UI 原生的传输字段控制方式。

```csharp theme={null}
using AGUI.Abstractions;
using Microsoft.Extensions.AI;

List<ChatResponseUpdate> firstTurn = [];
await foreach (ChatResponseUpdate update in client.GetStreamingResponseAsync(
    [new ChatMessage(ChatRole.User, "Hello, tell me about serialization")],
    cancellationToken: CancellationToken.None))
{
    firstTurn.Add(update);
    Console.Write(update.Text);
}

RunStartedEvent? runStarted = firstTurn
    .Select(update => update.RawRepresentation)
    .OfType<RunStartedEvent>()
    .FirstOrDefault();

ChatOptions followUpOptions = new()
{
    RawRepresentationFactory = _ => new RunAgentInput
    {
        ThreadId = runStarted?.ThreadId ?? string.Empty,
        ParentRunId = runStarted?.RunId,
    },
};

await foreach (ChatResponseUpdate update in client.GetStreamingResponseAsync(
    [new ChatMessage(ChatRole.User, "Tell me more about event compaction")],
    followUpOptions,
    CancellationToken.None))
{
    Console.Write(update.Text);
}
```

> [!TIP]
>
> 要让下一次请求从此前的运行创建分支，请使用 `ParentRunId`。
> 若只需延续同一线程，省略它即可。

## 中断与审批

当 AG-UI 服务器以中断结果结束运行时，客户端以 MEAI 内容呈现暂停。

* 工具调用审批转换为 `ToolApprovalRequestContent`。
* 其他中断转换为 `InterruptRequestContent`。

调用方追加一条响应消息并发送下一次请求。客户端从最新消息中提取 `ToolApprovalResponseContent` 和 `InterruptResponseContent`，以 `RunAgentInput.Resume` 的形式发出。

```csharp theme={null}
using AGUI.Abstractions;
using Microsoft.Extensions.AI;

List<ChatMessage> messages =
[
    new(ChatRole.User, "Delete the generated files"),
];

ChatResponse firstResponse = await client.GetResponseAsync(
    messages,
    cancellationToken: CancellationToken.None);

ToolApprovalRequestContent? approval = firstResponse.Messages
    .SelectMany(message => message.Contents)
    .OfType<ToolApprovalRequestContent>()
    .FirstOrDefault();

if (approval?.ToolCall is FunctionCallContent toolCall)
{
    messages.AddRange(firstResponse.Messages);
    messages.Add(new ChatMessage(ChatRole.User,
    [
        new ToolApprovalResponseContent(approval.RequestId, approved: true, toolCall),
    ]));

    ChatResponse resumed = await client.GetResponseAsync(
        messages,
        cancellationToken: CancellationToken.None);

    Console.WriteLine(resumed.Text);
}
```

对于非工具中断，使用 `InterruptResponseContent` 响应。

```csharp theme={null}
using System.Text.Json;
using AGUI.Abstractions;
using Microsoft.Extensions.AI;

static ChatMessage CreateInterruptResponse(InterruptRequestContent request)
{
    using JsonDocument payload = JsonDocument.Parse("""{"approved":true}""");

    return new ChatMessage(ChatRole.User,
    [
        new InterruptResponseContent(request.RequestId)
        {
            Payload = payload.RootElement.Clone(),
        },
    ]);
}
```

`InterruptResponseContent.Metadata` 可选，用于携带响应的封装数据，例如证明决策未被篡改的签名、路由键等。`Payload` 则是智能体要求的答案。客户端将封装数据复制到恢复条目的 `metadata`，托管层通过 `InterruptResponseContent` 将其交回服务器管道，参见[元数据](https://docs.ag-ui.com/concepts/metadata.md#resume-entries)。

```csharp theme={null}
new InterruptResponseContent(request.RequestId)
{
    Payload = payload.RootElement.Clone(),
    Metadata = JsonDocument.Parse(
        """{"definitionId":"review-plan","key":"afterModel-review"}""")
        .RootElement.Clone(),
}
```

## 相关参考

* [传输](https://docs.ag-ui.com/sdk/dotnet/client/transport.md)
* [事件](https://docs.ag-ui.com/sdk/dotnet/abstractions/events.md)
* [核心协议类型](https://docs.ag-ui.com/sdk/dotnet/abstractions/types.md)


本文档使用开发者文档平台 [Mintlify](https://mintlify.com) 构建和托管。