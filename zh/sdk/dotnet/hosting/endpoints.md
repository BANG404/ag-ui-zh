# 端点

> 将 IChatClient 托管为 AG-UI 端点

# 端点

AG-UI 端点是常规的 ASP.NET Core POST 端点。它接收 `RunAgentInput`，调用 `IChatClient`，将流式响应转换成 AG-UI 事件，再返回服务器发送事件。

## 注册 AG-UI 服务

启动时调用 `AddAGUI()`。它使用 AG-UI 源生成的序列化器上下文配置 ASP.NET Core JSON 选项，并注册 `IChatClient` 管道使用的中断内容类型。

```csharp theme={null}
var builder = WebApplication.CreateBuilder(args);

builder.Services.AddAGUI();
// Register your Microsoft.Extensions.AI IChatClient here.

var app = builder.Build();

app.MapAGUI("/");

app.Run();
```

## 端点模式

每个 AG-UI 端点都遵循相同的五个步骤。

**1. 接收 RunAgentInput**

映射接收 `[FromBody] RunAgentInput` 的 POST 端点。

**2. 创建 ChatRequestContext**

调用 `input.ToChatRequestContext(jsonSerializerOptions, streamOptions?)`，返回的上下文提供 `ctx.Messages` 和 `ctx.ChatOptions`。

**3. 调用 IChatClient**

将 `ctx.Messages` 和 `ctx.ChatOptions` 传给 `chatClient.GetStreamingResponseAsync(...)`。

**4. 转换为 AG-UI 事件**

将 `ChatResponseUpdate` 流传入 `.AsAGUIEventStreamAsync(ctx, cancellationToken)`。

**5. 返回服务器发送事件**

返回 `TypedResults.ServerSentEvents(WrapAsSseItems(events, ct))`。

## 最简端点

以下是 .NET 示例所用的标准端点结构。

```csharp theme={null}
using System.Net.ServerSentEvents;
using System.Runtime.CompilerServices;
using AGUI.Abstractions;
using AGUI.Server;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Routing;
using Microsoft.Extensions.AI;
using Microsoft.Extensions.Options;

using JsonOptions = Microsoft.AspNetCore.Http.Json.JsonOptions;

namespace MyAgent.Server;

internal static class AGUIEndpoint
{
    internal static IEndpointConventionBuilder MapAGUI(
        this IEndpointRouteBuilder endpoints,
        string pattern)
    {
        return endpoints.MapPost(pattern, (
            [FromBody] RunAgentInput input,
            [FromServices] IChatClient chatClient,
            [FromServices] IOptions<JsonOptions> jsonOptions,
            CancellationToken cancellationToken) =>
        {
            var jsonSerializerOptions = jsonOptions.Value.SerializerOptions;

            var ctx = input.ToChatRequestContext(jsonSerializerOptions);

            var updates = chatClient.GetStreamingResponseAsync(
                ctx.Messages,
                ctx.ChatOptions,
                cancellationToken);

            var events = updates.AsAGUIEventStreamAsync(ctx, cancellationToken);

            return TypedResults.ServerSentEvents(
                WrapAsSseItems(events, cancellationToken));
        });
    }

    private static async IAsyncEnumerable<SseItem<BaseEvent>> WrapAsSseItems(
        IAsyncEnumerable<BaseEvent> events,
        [EnumeratorCancellation] CancellationToken cancellationToken)
    {
        await foreach (var evt in events
            .WithCancellation(cancellationToken)
            .ConfigureAwait(false))
        {
            yield return new SseItem<BaseEvent>(evt);
        }
    }
}
```

## 关键 API

### ToChatRequestContext

`ToChatRequestContext` 将 AG-UI 请求适配成 `Microsoft.Extensions.AI` 请求格式。

```csharp theme={null}
var ctx = input.ToChatRequestContext(jsonSerializerOptions);
```

`ChatRequestContext` 包含以下内容。

* `ctx.Input` — 原始 `RunAgentInput`
* `ctx.Messages` — 转换后的 `List<ChatMessage>`
* `ctx.ChatOptions` — 配置好的 `ChatOptions`

下游聊天客户端和工具也可以在 `ctx.ChatOptions.AdditionalProperties[AGUIConstants.RunAgentInputKey]` 获取原始输入。

> [!TIP]
>
> 客户端工具和审批流程自动路由。客户端在
> `RunAgentInput.Tools` 中声明的工具会安装到 `ctx.ChatOptions.Tools` 上，
> 并通过审批管道进行路由。

### AsAGUIEventStreamAsync

`AsAGUIEventStreamAsync` 将流式传输的 `ChatResponseUpdate` 值转换为 AG-UI `BaseEvent` 值。

```csharp theme={null}
var events = updates.AsAGUIEventStreamAsync(ctx, cancellationToken);
```

它发出运行生命周期事件，将文本内容映射到 `TEXT_MESSAGE_*` 事件，将 `FunctionCallContent` 和 `FunctionResultContent` 映射到工具事件，将 `TextReasoningContent` 映射到推理事件，并透传 `ChatResponseUpdate.RawRepresentation` 中保存的所有 `BaseEvent`。

### WrapAsSseItems

ASP.NET Core 的 `TypedResults.ServerSentEvents` 写入 `SseItem<T>` 值。这个辅助函数将每个 AG-UI 事件封装在 `SseItem<BaseEvent>` 中。

```csharp theme={null}
return TypedResults.ServerSentEvents(
    WrapAsSseItems(events, cancellationToken));
```

## 添加流选项

端点需要自定义流转换时，请传入 `AGUIStreamOptions`。

```csharp theme={null}
var streamOptions = new AGUIStreamOptions()
    .MapResultAsStateSnapshot("write_document");

var ctx = input.ToChatRequestContext(jsonSerializerOptions, streamOptions);
```

可用的映射钩子见[扩展机制](https://docs.ag-ui.com/sdk/dotnet/hosting/extensibility.md)。


本文档使用开发者文档平台 [Mintlify](https://mintlify.com) 构建和托管。