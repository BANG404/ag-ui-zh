# 扩展机制

> 通过 AGUIStreamOptions 自定义 AG-UI 流转换

# 扩展机制

`AGUIStreamOptions` 可以自定义将 `ChatResponseUpdate` 流转换为 AG-UI 事件的方式。它采用仅含方法的流式接口。先创建实例，再注册 `Map*` 钩子，最后传给 `ToChatRequestContext`。

```csharp theme={null}
var streamOptions = new AGUIStreamOptions()
    .MapResultAsStateSnapshot("create_plan");

var ctx = input.ToChatRequestContext(jsonSerializerOptions, streamOptions);
```

服务器需要提供框架特有的内容类型、自定义中断、状态更新或流式工具参数预览时，可使用流选项。

## 内置转换

常规场景无需设置流选项。托管层已支持以下映射。

* `TextContent` 映射至 `TEXT_MESSAGE_*`
* `TextReasoningContent` 映射至 `REASONING_*`
* `FunctionCallContent` 映射至 `TOOL_CALL_*`
* `FunctionResultContent` 映射至 `TOOL_CALL_RESULT`
* `ToolApprovalRequestContent` 和 `InterruptRequestContent` 映射为中断结果
* 包含 `BaseEvent` 的 `ChatResponseUpdate.RawRepresentation` 直接映射为该事件

> [!NOTE]
>
> 若 `ChatResponseUpdate.RawRepresentation` 是 `BaseEvent`，托管
> 层将原样发出它。对于自定义
> `IChatClient` 封装器，这通常是注入 `StateSnapshotEvent`、`CustomEvent` 或
> `RawEvent` 值的最简单方式。

## MapContent

`MapContent(Func<AIContent, IEnumerable<BaseEvent>?> mapper)` 接收尚未映射的 `AIContent`，返回要发出的 AG-UI 事件。返回 `null` 可让下一个映射器尝试处理该内容。

```csharp theme={null}
using AGUI.Abstractions;
using AGUI.Server;
using Microsoft.Extensions.AI;

public sealed class WorkflowStepContent : AIContent
{
    public string StepName { get; set; } = string.Empty;
}

var streamOptions = new AGUIStreamOptions()
    .MapContent(content =>
        content is WorkflowStepContent step
            ? [new StepStartedEvent { StepName = step.StepName }]
            : null);
```

适用于工作流标记、进度通知或领域事件等框架特有的内容类型。

> [!TIP]
>
> `TextReasoningContent` 已获原生支持。步骤 07 的示例发出
> `TextReasoningContent`，托管层自动将其转换为推理事件，
> 无需自定义 `MapContent` 配置。

## MapInterrupt

`MapInterrupt(Func<AIContent, AGUIInterrupt?> mapper)` 接收尚未映射的 `AIContent`，并在运行需要用户输入时返回 `AGUIInterrupt`。托管层发出带有中断结果的 `RunFinishedEvent`，随后停止运行。返回 `null` 可继续交给下一个映射器或 `MapContent` 处理。

```csharp theme={null}
using AGUI.Abstractions;
using AGUI.Server;
using Microsoft.Extensions.AI;

public sealed class ConfirmationRequiredContent : AIContent
{
    public string RequestId { get; set; } = string.Empty;

    public string Message { get; set; } = string.Empty;
}

var streamOptions = new AGUIStreamOptions()
    .MapInterrupt(content =>
        content is ConfirmationRequiredContent confirmation
            ? new AGUIInterrupt
            {
                Id = confirmation.RequestId,
                Reason = InterruptReasons.Confirmation,
                Message = confirmation.Message,
            }
            : null);
```

适用于内置 `InterruptRequestContent` 或工具审批内容无法表示的自定义人工参与内容。

## MapCall

`MapCall(string toolName, Func<FunctionCallContent, IEnumerable<BaseEvent>> mapper)` 接收匹配的 `FunctionCallContent`，在常规工具调用开始、参数和结束事件之后发出额外事件。

```csharp theme={null}
using System.Text.Json;
using AGUI.Abstractions;
using AGUI.Server;

string? lastDocument = null;

var streamOptions = new AGUIStreamOptions()
    .MapCall("write_document", call =>
    {
        var document = call.Arguments?.TryGetValue("document", out var value) == true
            ? value?.ToString()
            : null;

        if (string.IsNullOrEmpty(document) || document == lastDocument)
        {
            return [];
        }

        lastDocument = document;

        var snapshot = JsonSerializer.SerializeToElement(new
        {
            document
        });

        return [new StateSnapshotEvent { Snapshot = snapshot }];
    });
```

适用于流式工具参数预览。例如，模型在为 `write_document` 构建参数时，界面即可实时更新文档预览，无需等待服务端工具执行完毕。

## MapResult

`MapResult(string toolName, Func<FunctionResultContent, IEnumerable<BaseEvent>> mapper)` 接收匹配的工具结果，并在常规 `ToolCallResultEvent` 之后发出额外事件。

```csharp theme={null}
using System.Text.Json;
using AGUI.Abstractions;
using AGUI.Server;

var streamOptions = new AGUIStreamOptions()
    .MapResult("save_recipe", result =>
    {
        var snapshot = JsonSerializer.SerializeToElement(new
        {
            saved = true,
            recipe = result.Result,
        });

        return
        [
            new StateSnapshotEvent { Snapshot = snapshot },
            new CustomEvent
            {
                Name = "recipe.saved",
                Value = snapshot,
            },
        ];
    });
```

服务端工具结果需要同时更新状态、活动或应用专属界面时，可使用此功能。

## 状态映射辅助方法

以下两个便捷方法覆盖常见的状态管理场景。

```csharp theme={null}
var streamOptions = new AGUIStreamOptions()
    .MapResultAsStateSnapshot("create_plan")
    .MapResultAsStateDelta("update_plan_step");
```

* `MapResultAsStateSnapshot(toolName)` 发出 `StateSnapshotEvent`
* `MapResultAsStateDelta(toolName)` 发出 `StateDeltaEvent`

两个方法都要求 `FunctionResultContent.Result` 为 `JsonElement` 类型。若工具返回其他类型，请使用 `MapResult` 并自行序列化返回值。

## 透传 RawRepresentation

对自定义 `IChatClient` 封装器而言，将 `RawRepresentation` 设为 AG-UI 事件往往比定义新的 `AIContent` 类型更简单。

```csharp theme={null}
using System.Text.Json;
using AGUI.Abstractions;
using Microsoft.Extensions.AI;

var state = JsonSerializer.SerializeToElement(new
{
    status = "ready"
});

yield return new ChatResponseUpdate
{
    RawRepresentation = new StateSnapshotEvent
    {
        Snapshot = state,
    },
};
```

转换器直接发出 `StateSnapshotEvent`。若原始事件出现在运行开始前，托管层会先发出 `RUN_STARTED`。

## 链式调用

可以注册多个 `MapContent` 或 `MapInterrupt` 回调。它们按注册顺序依次尝试，以第一个非空结果为准。

```csharp theme={null}
var streamOptions = new AGUIStreamOptions()
    .MapInterrupt(TryMapConfirmation)
    .MapInterrupt(TryMapInputRequest)
    .MapContent(TryMapWorkflowStep)
    .MapContent(TryMapProgress);
```

让每个映射保持简短、职责单一。标准文本、推理、工具和中断使用内置转换，仅为服务器特有的事件添加流选项。


本文档使用开发者文档平台 [Mintlify](https://mintlify.com) 构建和托管。