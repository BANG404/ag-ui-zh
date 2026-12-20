# 事件

> AGUI.Abstractions 流式事件类型参考

# 事件

AG-UI 采用事件驱动的流式架构。智能体后端通过事件向前端界面传递信息。在 .NET 中，所有协议事件都继承自 `BaseEvent`，并带有 `type` 判别字段。

## 事件类型常量

`AGUIEventTypes` 定义了传输时使用的全大写下划线式判别值。

```csharp theme={null}
AGUIEventTypes.RunStarted; // "RUN_STARTED"
AGUIEventTypes.RunFinished; // "RUN_FINISHED"
AGUIEventTypes.RunError; // "RUN_ERROR"
AGUIEventTypes.StepStarted; // "STEP_STARTED"
AGUIEventTypes.StepFinished; // "STEP_FINISHED"
AGUIEventTypes.TextMessageStart; // "TEXT_MESSAGE_START"
AGUIEventTypes.TextMessageContent; // "TEXT_MESSAGE_CONTENT"
AGUIEventTypes.TextMessageEnd; // "TEXT_MESSAGE_END"
AGUIEventTypes.ToolCallStart; // "TOOL_CALL_START"
AGUIEventTypes.ToolCallArgs; // "TOOL_CALL_ARGS"
AGUIEventTypes.ToolCallEnd; // "TOOL_CALL_END"
AGUIEventTypes.ToolCallResult; // "TOOL_CALL_RESULT"
AGUIEventTypes.StateSnapshot; // "STATE_SNAPSHOT"
AGUIEventTypes.StateDelta; // "STATE_DELTA"
AGUIEventTypes.MessagesSnapshot; // "MESSAGES_SNAPSHOT"
AGUIEventTypes.ActivitySnapshot; // "ACTIVITY_SNAPSHOT"
AGUIEventTypes.ActivityDelta; // "ACTIVITY_DELTA"
AGUIEventTypes.ReasoningStart; // "REASONING_START"
AGUIEventTypes.ReasoningMessageStart; // "REASONING_MESSAGE_START"
AGUIEventTypes.ReasoningMessageContent; // "REASONING_MESSAGE_CONTENT"
AGUIEventTypes.ReasoningMessageEnd; // "REASONING_MESSAGE_END"
AGUIEventTypes.ReasoningMessageChunk; // "REASONING_MESSAGE_CHUNK"
AGUIEventTypes.ReasoningEnd; // "REASONING_END"
AGUIEventTypes.ReasoningEncryptedValue; // "REASONING_ENCRYPTED_VALUE"
AGUIEventTypes.Raw; // "RAW"
AGUIEventTypes.Custom; // "CUSTOM"
```

## BaseEvent

所有事件都继承自 `BaseEvent`。

```csharp theme={null}
public abstract class BaseEvent
{
    public abstract string Type { get; } // "type"
    public long? Timestamp { get; set; } // "timestamp"
    public JsonElement? RawEvent { get; set; } // "rawEvent"
    public JsonElement? Metadata { get; set; } // "metadata"
}
```

| C# 属性 | JSON 字段 | 类型 | 说明 |
| - | - | - | - |
| `Type` | `type` | `string` | 事件判别值 |
| `Timestamp` | `timestamp` | `long?` | 可选的事件时间戳 |
| `RawEvent` | `rawEvent` | `JsonElement?` | 可选的原始事件数据 |
| `Metadata` | `metadata` | `JsonElement?` | 可选的附加信息，键名不限 |

`Metadata` 允许自定义键，每个键可对应任意 JSON 值，包括 `null`。对象可以缺省，但只要存在就不会是 `null`。显式的 `null` 会被读作缺省，缺省对象在传输时会被省略，不会序列化成 `null`。`AGUIMetadata.ReservedKey`（`"ag-ui"`）保留给 AG-UI 自用。

## 生命周期事件

生命周期事件反映运行和步骤的生命周期。

### RunStartedEvent

表示智能体开始运行。

```csharp theme={null}
var evt = new RunStartedEvent
{
    ThreadId = "thread-1",
    RunId = "run-1",
    ParentRunId = "run-0",
    Input = input,
    ProtocolVersion = AGUIProtocol.Version
};
```

| C# 属性 | JSON 字段 | 类型 | 说明 |
| - | - | - | - |
| `Type` | `type` | `"RUN_STARTED"` | 事件判别值 |
| `ThreadId` | `threadId` | `string` | 会话线程 ID |
| `RunId` | `runId` | `string` | 智能体运行 ID |
| `ParentRunId` | `parentRunId` | `string?` | 可选的父运行 ID |
| `Input` | `input` | `RunAgentInput?` | 可选的运行输入数据 |
| `ProtocolVersion` | `protocolVersion` | `string?` | 生产者使用的 AG-UI 协议版本。手动构建此事件时，务必将其设为 `AGUIProtocol.Version`（`"1.0"`）。缺少该字段的流会按 1.0 之前的版本读取 |

### RunFinishedEvent

表示智能体运行完成。

```csharp theme={null}
var evt = new RunFinishedEvent
{
    ThreadId = "thread-1",
    RunId = "run-1",
    Outcome = new RunFinishedSuccessOutcome()
};
```

| C# 属性 | JSON 字段 | 类型 | 说明 |
| - | - | - | - |
| `Type` | `type` | `"RUN_FINISHED"` | 事件判别值 |
| `ThreadId` | `threadId` | `string` | 会话线程 ID |
| `RunId` | `runId` | `string` | 智能体运行 ID |
| `Result` | `result` | `JsonElement?` | 可选的运行结果 |
| `Outcome` | `outcome` | `RunFinishedOutcome?` | 可选的带类型的运行结局 |
| `Usage` | `usage` | `IList<TokenUsage>?` | 可选的运行令牌用量 |

`RunFinishedOutcome` 为多态值，可取 `type: "success"` 或 `type: "interrupt"`。`RunFinishedInterruptOutcome` 携带的 `interrupts` 类型为 `IList<AGUIInterrupt>`。

`Usage` 详见 [TokenUsage](#tokenusage)。

### RunErrorEvent

表示智能体运行期间出错。

```csharp theme={null}
var evt = new RunErrorEvent
{
    Message = "The model request failed.",
    Code = "model_error"
};
```

| C# 属性 | JSON 字段 | 类型 | 说明 |
| - | - | - | - |
| `Type` | `type` | `"RUN_ERROR"` | 事件判别值 |
| `Message` | `message` | `string` | 错误消息 |
| `Code` | `code` | `string?` | 可选的错误码 |
| `Usage` | `usage` | `IList<TokenUsage>?` | 可选的失败前已累计用量 |

### TokenUsage

两种运行终止事件均携带提供商报告的令牌用量。每个 `(provider, model)` 组合对应一条记录，因此一次运行调用多个模型时可以分别统计。只需要总数的消费方可将各项相加。

```csharp theme={null}
var evt = new RunFinishedEvent
{
    ThreadId = "thread-1",
    RunId = "run-1",
    Outcome = new RunFinishedSuccessOutcome(),
    Usage =
    [
        new TokenUsage
        {
            Provider = "openai",
            Model = "gpt-4o",
            InputTokens = 658,
            OutputTokens = 188,
            TotalTokens = 846
        }
    ]
};
```

| C# 属性 | JSON 字段 | 类型 | 说明 |
| - | - | - | - |
| `Provider` | `provider` | `string?` | 处理请求的提供商 |
| `Model` | `model` | `string?` | 处理请求的模型 |
| `InputTokens` | `inputTokens` | `long?` | 全部输入令牌，包括缓存读写 |
| `OutputTokens` | `outputTokens` | `long?` | 全部输出令牌，包括推理 |
| `TotalTokens` | `totalTokens` | `long?` | `inputTokens` 与 `outputTokens` 之和 |
| `ReasoningTokens` | `reasoningTokens` | `long?` | 用于推理的输出令牌，计入 `outputTokens` |
| `CachedInputTokens` | `cachedInputTokens` | `long?` | 从提示词缓存读取的输入令牌，计入 `inputTokens` |
| `CacheWriteInputTokens` | `cacheWriteInputTokens` | `long?` | 写入提示词缓存的输入令牌，计入 `inputTokens`。`Microsoft.Extensions.AI` 没有对应的专用属性，因此 `AGUI.Server` 从 `UsageDetails.AdditionalCounts["CacheWriteInputTokens"]` 读取，`AGUI.Client` 也写入该处 |

所有字段均可选。计数为空表示提供商未报告，与报告零值有区别。`usage` 不会补造未报告的计数。该类型仅存放数值，不包含提示词、补全内容、消息、工具参数或线程、运行、用户标识符。

使用 `AGUI.Server` 托管时，系统自动累计 Microsoft.Extensions.AI 以 `UsageContent` 形式报告的用量，并附加到终止事件。`ModelId` 提供模型标签，可通过 `AGUIStreamOptions.WithUsageProvider("openai")` 设置提供商标签。

### StepStartedEvent

表示指定名称的步骤开始。

```csharp theme={null}
var evt = new StepStartedEvent { StepName = "plan" };
```

| C# 属性 | JSON 字段 | 类型 | 说明 |
| - | - | - | - |
| `Type` | `type` | `"STEP_STARTED"` | 事件判别值 |
| `StepName` | `stepName` | `string` | 步骤名称 |

### StepFinishedEvent

表示指定名称的步骤完成。

```csharp theme={null}
var evt = new StepFinishedEvent { StepName = "plan" };
```

| C# 属性 | JSON 字段 | 类型 | 说明 |
| - | - | - | - |
| `Type` | `type` | `"STEP_FINISHED"` | 事件判别值 |
| `StepName` | `stepName` | `string` | 步骤名称 |

## 文本消息事件

文本消息事件按开始、内容、结束的顺序流式传输助手文本。

### TextMessageStartEvent

```csharp theme={null}
var evt = new TextMessageStartEvent
{
    MessageId = "msg-1",
    Role = AGUIRoles.Assistant,
    Name = "assistant"
};
```

| C# 属性 | JSON 字段 | 类型 | 说明 |
| - | - | - | - |
| `Type` | `type` | `"TEXT_MESSAGE_START"` | 事件判别值 |
| `MessageId` | `messageId` | `string` | 消息 ID |
| `Role` | `role` | `string` | 消息角色，通常为 `"assistant"` |
| `Name` | `name` | `string?` | 可选的发送者名称 |

### TextMessageContentEvent

```csharp theme={null}
var evt = new TextMessageContentEvent
{
    MessageId = "msg-1",
    Delta = "Hello"
};
```

| C# 属性 | JSON 字段 | 类型 | 说明 |
| - | - | - | - |
| `Type` | `type` | `"TEXT_MESSAGE_CONTENT"` | 事件判别值 |
| `MessageId` | `messageId` | `string` | 开始事件中的消息 ID |
| `Delta` | `delta` | `string` | 文本增量 |

### TextMessageEndEvent

```csharp theme={null}
var evt = new TextMessageEndEvent { MessageId = "msg-1" };
```

| C# 属性 | JSON 字段 | 类型 | 说明 |
| - | - | - | - |
| `Type` | `type` | `"TEXT_MESSAGE_END"` | 事件判别值 |
| `MessageId` | `messageId` | `string` | 开始事件中的消息 ID |

## 工具调用事件

工具调用事件流式传输调用参数及可选的服务端结果。

### ToolCallStartEvent

```csharp theme={null}
var evt = new ToolCallStartEvent
{
    ParentMessageId = "msg-1",
    ToolCallId = "call-1",
    ToolCallName = "get_weather"
};
```

| C# 属性 | JSON 字段 | 类型 | 说明 |
| - | - | - | - |
| `Type` | `type` | `"TOOL_CALL_START"` | 事件判别值 |
| `ParentMessageId` | `parentMessageId` | `string?` | 可选的父助手消息 ID |
| `ToolCallId` | `toolCallId` | `string` | 工具调用 ID |
| `ToolCallName` | `toolCallName` | `string` | 工具名称 |

### ToolCallArgsEvent

```csharp theme={null}
var evt = new ToolCallArgsEvent
{
    ToolCallId = "call-1",
    Delta = """{"city":"Seattle"}"""
};
```

| C# 属性 | JSON 字段 | 类型 | 说明 |
| - | - | - | - |
| `Type` | `type` | `"TOOL_CALL_ARGS"` | 事件判别值 |
| `ToolCallId` | `toolCallId` | `string` | 工具调用 ID |
| `Delta` | `delta` | `string` | 参数 JSON 片段 |

### ToolCallEndEvent

```csharp theme={null}
var evt = new ToolCallEndEvent { ToolCallId = "call-1" };
```

| C# 属性 | JSON 字段 | 类型 | 说明 |
| - | - | - | - |
| `Type` | `type` | `"TOOL_CALL_END"` | 事件判别值 |
| `ToolCallId` | `toolCallId` | `string` | 工具调用 ID |

### ToolCallResultEvent

```csharp theme={null}
var evt = new ToolCallResultEvent
{
    MessageId = "tool-msg-1",
    ToolCallId = "call-1",
    Content = """{"temperature":72}""",
    Role = AGUIRoles.Tool
};
```

| C# 属性 | JSON 字段 | 类型 | 说明 |
| - | - | - | - |
| `Type` | `type` | `"TOOL_CALL_RESULT"` | 事件判别值 |
| `MessageId` | `messageId` | `string` | 工具结果消息 ID |
| `ToolCallId` | `toolCallId` | `string` | 工具调用 ID |
| `Content` | `content` | `string` | 工具结果内容 |
| `Role` | `role` | `string?` | 可选的角色，通常为 `"tool"` |

## 状态管理事件

状态事件用于同步前端状态和消息历史。

### StateSnapshotEvent

提供完整状态快照。

```csharp theme={null}
var evt = new StateSnapshotEvent
{
    Snapshot = JsonDocument.Parse("""{"draft":"hello"}""").RootElement.Clone()
};
```

| C# 属性 | JSON 字段 | 类型 | 说明 |
| - | - | - | - |
| `Type` | `type` | `"STATE_SNAPSHOT"` | 事件判别值 |
| `Snapshot` | `snapshot` | `JsonElement` | 完整状态值 |

### StateDeltaEvent

提供增量状态变更，通常采用 JSON Patch 操作。

```csharp theme={null}
var evt = new StateDeltaEvent
{
    Delta = JsonDocument.Parse("""
        [{ "op": "replace", "path": "/draft", "value": "hello world" }]
        """).RootElement.Clone()
};
```

| C# 属性 | JSON 字段 | 类型 | 说明 |
| - | - | - | - |
| `Type` | `type` | `"STATE_DELTA"` | 事件判别值 |
| `Delta` | `delta` | `JsonElement` | 状态增量数据 |

### MessagesSnapshotEvent

用服务器端的会话历史替换前端历史。

```csharp theme={null}
var evt = new MessagesSnapshotEvent
{
    Messages =
    [
        new AGUIUserMessage { Id = "user-1", Content = "Hello" }
    ]
};
```

| C# 属性 | JSON 字段 | 类型 | 说明 |
| - | - | - | - |
| `Type` | `type` | `"MESSAGES_SNAPSHOT"` | 事件判别值 |
| `Messages` | `messages` | `IList<AGUIMessage>` | 完整消息列表 |

## 推理事件

推理事件对外提供模型或智能体的推理流，可在消息历史中创建和更新 `AGUIReasoningMessage` 条目。

### ReasoningStartEvent

```csharp theme={null}
var evt = new ReasoningStartEvent { MessageId = "reasoning-1" };
```

| C# 属性 | JSON 字段 | 类型 | 说明 |
| - | - | - | - |
| `Type` | `type` | `"REASONING_START"` | 事件判别值 |
| `MessageId` | `messageId` | `string` | 推理阶段 ID |

### ReasoningMessageStartEvent

```csharp theme={null}
var evt = new ReasoningMessageStartEvent
{
    MessageId = "reasoning-1",
    Role = AGUIRoles.Reasoning
};
```

| C# 属性 | JSON 字段 | 类型 | 说明 |
| - | - | - | - |
| `Type` | `type` | `"REASONING_MESSAGE_START"` | 事件判别值 |
| `MessageId` | `messageId` | `string` | 推理消息 ID |
| `Role` | `role` | `string` | 默认为 `"reasoning"` |

### ReasoningMessageContentEvent

```csharp theme={null}
var evt = new ReasoningMessageContentEvent
{
    MessageId = "reasoning-1",
    Delta = "Checking constraints..."
};
```

| C# 属性 | JSON 字段 | 类型 | 说明 |
| - | - | - | - |
| `Type` | `type` | `"REASONING_MESSAGE_CONTENT"` | 事件判别值 |
| `MessageId` | `messageId` | `string` | 推理消息 ID |
| `Delta` | `delta` | `string` | 推理内容增量 |

### ReasoningMessageEndEvent

```csharp theme={null}
var evt = new ReasoningMessageEndEvent { MessageId = "reasoning-1" };
```

| C# 属性 | JSON 字段 | 类型 | 说明 |
| - | - | - | - |
| `Type` | `type` | `"REASONING_MESSAGE_END"` | 事件判别值 |
| `MessageId` | `messageId` | `string` | 推理消息 ID |

### ReasoningMessageChunkEvent

紧凑的推理消息分块事件，各字段可选。

```csharp theme={null}
var evt = new ReasoningMessageChunkEvent
{
    MessageId = "reasoning-1",
    Delta = "Partial reasoning..."
};
```

| C# 属性 | JSON 字段 | 类型 | 说明 |
| - | - | - | - |
| `Type` | `type` | `"REASONING_MESSAGE_CHUNK"` | 事件判别值 |
| `MessageId` | `messageId` | `string?` | 可选的推理消息 ID |
| `Delta` | `delta` | `string?` | 可选的推理内容增量 |

### ReasoningEndEvent

```csharp theme={null}
var evt = new ReasoningEndEvent { MessageId = "reasoning-1" };
```

| C# 属性 | JSON 字段 | 类型 | 说明 |
| - | - | - | - |
| `Type` | `type` | `"REASONING_END"` | 事件判别值 |
| `MessageId` | `messageId` | `string` | 推理阶段 ID |

### ReasoningEncryptedValueEvent

向消息或工具调用附加加密值。

```csharp theme={null}
var evt = new ReasoningEncryptedValueEvent
{
    Subtype = "message",
    EntityId = "reasoning-1",
    EncryptedValue = "opaque-token"
};
```

| C# 属性 | JSON 字段 | 类型 | 说明 |
| - | - | - | - |
| `Type` | `type` | `"REASONING_ENCRYPTED_VALUE"` | 事件判别值 |
| `Subtype` | `subtype` | `string` | 实体子类型，例如 `"message"` 或 `"tool-call"` |
| `EntityId` | `entityId` | `string` | 消息或工具调用 ID |
| `EncryptedValue` | `encryptedValue` | `string` | 不透明的加密值 |

## 活动事件

活动事件为界面渲染器提供结构化的进度状态。

### ActivitySnapshotEvent

```csharp theme={null}
var evt = new ActivitySnapshotEvent
{
    MessageId = "activity-1",
    ActivityType = "PLAN",
    Content = JsonDocument.Parse("""{"status":"running"}""").RootElement.Clone(),
    Replace = true
};
```

| C# 属性 | JSON 字段 | 类型 | 说明 |
| - | - | - | - |
| `Type` | `type` | `"ACTIVITY_SNAPSHOT"` | 事件判别值 |
| `MessageId` | `messageId` | `string` | 活动消息 ID |
| `ActivityType` | `activityType` | `string` | 活动判别值 |
| `Content` | `content` | `JsonElement` | 结构化活动内容 |
| `Replace` | `replace` | `bool?` | 可选的替换或合并提示 |

### ActivityDeltaEvent

```csharp theme={null}
var evt = new ActivityDeltaEvent
{
    MessageId = "activity-1",
    ActivityType = "PLAN",
    Patch = JsonDocument.Parse("""
        [{ "op": "replace", "path": "/status", "value": "done" }]
        """).RootElement.Clone()
};
```

| C# 属性 | JSON 字段 | 类型 | 说明 |
| - | - | - | - |
| `Type` | `type` | `"ACTIVITY_DELTA"` | 事件判别值 |
| `MessageId` | `messageId` | `string` | 活动消息 ID |
| `ActivityType` | `activityType` | `string` | 活动判别值 |
| `Patch` | `patch` | `JsonElement` | 活动 JSON Patch 数据 |

## 子智能体事件

这些事件表示智能体已将任务委派给子智能体，前端可据此标明输出来自哪个子智能体。大多数其他事件类型通过可选的 `SubagentRunId` 传递归属信息。

`SubagentRunId` 标识**一次调用**，同一子智能体运行两次会得到不同的值，无法用它标识可复用的子智能体定义。完整模型见[子智能体](https://docs.ag-ui.com/concepts/subagents.md)。

### SubagentStartedEvent

宣告一次新的子智能体调用，并指定显示名称。

```csharp theme={null}
var evt = new SubagentStartedEvent
{
    SubagentRunId = "sub-1",
    Name = "researcher",
    Description = "Searches for supporting sources"
};
```

| C# 属性 | JSON 字段 | 类型 | 说明 |
| - | - | - | - |
| `Type` | `type` | `"SUBAGENT_STARTED"` | 事件判别值 |
| `SubagentRunId` | `subagentRunId` | `string` | 本次调用的不透明 ID |
| `Name` | `name` | `string` | 声明的子智能体名称，用于显示 |
| `Description` | `description` | `string?` | 可选的描述 |
| `ParentSubagentRunId` | `parentSubagentRunId` | `string?` | 嵌套时的上级子智能体 |
| `ParentToolCallId` | `parentToolCallId` | `string?` | 创建此子智能体的工具调用 |
| `ParentMessageId` | `parentMessageId` | `string?` | 包含该工具调用的消息 |

### SubagentFinishedEvent

标记子智能体调用完成。

```csharp theme={null}
var evt = new SubagentFinishedEvent { SubagentRunId = "sub-1" };
```

| C# 属性 | JSON 字段 | 类型 | 说明 |
| - | - | - | - |
| `Type` | `type` | `"SUBAGENT_FINISHED"` | 事件判别值 |
| `SubagentRunId` | `subagentRunId` | `string` | 与 `SubagentStartedEvent` 中的 ID 一致 |
| `Result` | `result` | `object?` | 可选的数据，与 `RunFinishedEvent.Result` 对应 |
| `Outcome` | `outcome` | `SubagentFinishedOutcome?` | `SubagentFinishedSuccessOutcome` 或 `SubagentFinishedSuspendedOutcome`（可带 `InterruptIds`）。按旧版语义，`null` 表示成功。挂起表示已保存子智能体检查点，正在等待外部输入。`InterruptIds` 列出了运行级中断，收到相应答复后即可恢复。 |

### SubagentErrorEvent

标记子智能体调用失败。

```csharp theme={null}
var evt = new SubagentErrorEvent
{
    SubagentRunId = "sub-1",
    Message = "Search backend unavailable"
};
```

| C# 属性 | JSON 字段 | 类型 | 说明 |
| - | - | - | - |
| `Type` | `type` | `"SUBAGENT_ERROR"` | 事件判别值 |
| `SubagentRunId` | `subagentRunId` | `string` | 与 `SubagentStartedEvent` 中的 ID 一致 |
| `Message` | `message` | `string` | 便于阅读的错误消息 |
| `Code` | `code` | `string?` | 可选的错误码 |

### 其他事件的归属

多数事件类型提供可选的 `SubagentRunId`。没有该字段的事件归属于父智能体，因此从未设置该字段的流与引入子智能体之前的行为一致。

`RunStartedEvent`、`RunFinishedEvent` 和 `RunErrorEvent` 描述整次运行，不能指定归属。`MessagesSnapshotEvent` 则按消息携带归属信息。

`StateSnapshotEvent` 和 `StateDeltaEvent` 可以标注归属，用来记录哪个子智能体产生了更新，并不代表状态所有权。状态的作用域仍是整次运行，所有快照和增量都应用到该次运行唯一的状态文档。

事件转换为 `Microsoft.Extensions.AI` 类型时，由于这些类型没有专用字段，归属信息保存在 `ChatMessage.AdditionalProperties` 的 `agui.subagentRunId` 键下。

## 特殊事件

### RawEvent

原样传递未经处理的外部数据。

```csharp theme={null}
var evt = new RawEvent
{
    Event = JsonDocument.Parse("""{"provider":"example","event":"token"}""").RootElement.Clone(),
    Source = "provider"
};
```

| C# 属性 | JSON 字段 | 类型 | 说明 |
| - | - | - | - |
| `Type` | `type` | `"RAW"` | 事件判别值 |
| `Event` | `event` | `JsonElement` | 原始数据 |
| `Source` | `source` | `string?` | 可选的来源标识符 |

### CustomEvent

携带应用专用数据。

```csharp theme={null}
var evt = new CustomEvent
{
    Name = "progress",
    Value = JsonDocument.Parse("""{"percent":50}""").RootElement.Clone()
};
```

| C# 属性 | JSON 字段 | 类型 | 说明 |
| - | - | - | - |
| `Type` | `type` | `"CUSTOM"` | 事件判别值 |
| `Name` | `name` | `string` | 自定义事件名称 |
| `Value` | `value` | `JsonElement?` | 可选的自定义数据 |

## 序列化

`BaseEvent` 使用以 `type` 字段为判别依据的 JSON 转换器。所有具体事件类型都注册在 `AGUIJsonSerializerContext` 中。

```csharp theme={null}
BaseEvent evt = new TextMessageContentEvent
{
    MessageId = "msg-1",
    Delta = "Hello"
};

var json = JsonSerializer.Serialize(
    evt,
    AGUIJsonSerializerContext.Default.BaseEvent);
```


本文档使用开发者文档平台 [Mintlify](https://mintlify.com) 构建和托管。