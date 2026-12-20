# 传输

> AG-UI 客户端传输抽象和 HTTP 事件流

# 传输

`AGUI.Client` 通过 `IAGUITransport` 将聊天客户端与传输协议分离。`AGUIChatClient` 构建 `RunAgentInput` 并交给传输层，随后读取返回的 AG-UI `BaseEvent` 流。

```csharp theme={null}
using AGUI.Abstractions;
using AGUI.Client;
```

## IAGUITransport

`IAGUITransport` 只有一个方法。

```csharp theme={null}
public interface IAGUITransport
{
    IAsyncEnumerable<BaseEvent> SendAsync(
        RunAgentInput input,
        CancellationToken cancellationToken);
}
```

输入包含 AG-UI 线程 ID、运行 ID、消息历史、工具、状态、上下文、转发属性以及针对中断运行的恢复条目。输出是[事件参考](https://docs.ag-ui.com/sdk/dotnet/abstractions/events.md)中所述的有序 AG-UI 事件流。

## HTTP 传输

`AGUIChatClientOptions(HttpClient, endpoint)` 构造函数在内部创建内置 HTTP 传输层。

```csharp theme={null}
using AGUI.Client;
using Microsoft.Extensions.AI;

using HttpClient httpClient = new();
IChatClient client = new AGUIChatClient(new(httpClient, "https://api.example.com/agent"));
```

内置传输层发送 HTTP `POST` 请求，正文为序列化后的 `RunAgentInput`。它以服务器发送事件的形式读取响应，并将每条 SSE 反序列化为 `BaseEvent`。

> [!NOTE]
>
> `AGUIHttpTransport` 是内置的 HTTP+SSE 实现，
> 由 `AGUIChatClientOptions(HttpClient, endpoint)` 构造函数使用。大多数应用
> 无需直接实例化传输层。

## 自定义传输

若要在没有服务器的情况下测试，或采用其他传输方式，请实现 `IAGUITransport`，再将该实现传给 `AGUIChatClient`。

```csharp theme={null}
using System.Runtime.CompilerServices;
using AGUI.Abstractions;
using AGUI.Client;
using Microsoft.Extensions.AI;

public sealed class InMemoryAGUITransport : IAGUITransport
{
    public List<RunAgentInput> Requests { get; } = [];

    public async IAsyncEnumerable<BaseEvent> SendAsync(
        RunAgentInput input,
        [EnumeratorCancellation] CancellationToken cancellationToken)
    {
        Requests.Add(input);
        await Task.Yield();

        string threadId = string.IsNullOrEmpty(input.ThreadId) ? "thread_1" : input.ThreadId;
        string runId = string.IsNullOrEmpty(input.RunId) ? "run_1" : input.RunId;

        yield return new RunStartedEvent { ThreadId = threadId, RunId = runId, ProtocolVersion = AGUIProtocol.Version };
        yield return new TextMessageStartEvent { MessageId = "msg_1", Role = AGUIRoles.Assistant };
        yield return new TextMessageContentEvent { MessageId = "msg_1", Delta = "Hello from AG-UI" };
        yield return new TextMessageEndEvent { MessageId = "msg_1" };
        yield return new RunFinishedEvent { ThreadId = threadId, RunId = runId };
    }
}

IAGUITransport transport = new InMemoryAGUITransport();
IChatClient client = new AGUIChatClient(new() { Transport = transport });
```

## 事件转换

传输层返回 AG-UI 协议事件，随后 `AGUIChatClient` 将其转换为 `ChatResponseUpdate` 值。

* `RUN_STARTED` 确定 AG-UI 线程 ID 和运行 ID。
* 文本消息事件转换为流式文本更新。
* 工具调用事件转换为 MEAI 函数调用内容。
* 中断结果转换为 `ToolApprovalRequestContent` 或 `InterruptRequestContent`。
* `RUN_ERROR` 转换为 `ErrorContent` 更新。其 `message` 映射到 `ErrorContent.Message`，可选的 `code` 映射到 `ErrorContent.ErrorCode`。事件携带部分 `usage` 时，客户端还会发出 `UsageContent` 更新，让 `ChatResponse.Usage` 计入失败前消耗的令牌。

每次更新的 `ResponseId` 对应 AG-UI 运行 ID。客户端在返回更新前清除 `ConversationId`，使调用方持续向无状态 AG-UI 服务器发送完整消息历史。

## 取消

`SendAsync` 接收调用方的 `CancellationToken`。自定义传输层在发送请求和生成事件时均应检查它。

```csharp theme={null}
public async IAsyncEnumerable<BaseEvent> SendAsync(
    RunAgentInput input,
    [EnumeratorCancellation] CancellationToken cancellationToken)
{
    cancellationToken.ThrowIfCancellationRequested();

    await Task.Delay(TimeSpan.FromMilliseconds(10), cancellationToken);
    yield return new RunStartedEvent
    {
        ThreadId = input.ThreadId,
        RunId = input.RunId,
        ProtocolVersion = AGUIProtocol.Version,
    };

    cancellationToken.ThrowIfCancellationRequested();
    yield return new RunFinishedEvent { ThreadId = input.ThreadId, RunId = input.RunId };
}
```

## 相关参考

* [AGUIChatClient](https://docs.ag-ui.com/sdk/dotnet/client/chat-client.md)
* [事件](https://docs.ag-ui.com/sdk/dotnet/abstractions/events.md)
* [核心协议类型](https://docs.ag-ui.com/sdk/dotnet/abstractions/types.md)


本文档使用开发者文档平台 [Mintlify](https://mintlify.com) 构建和托管。