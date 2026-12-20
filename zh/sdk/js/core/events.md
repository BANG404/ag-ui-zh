# 事件

> 智能体与用户交互协议 SDK 的事件参考

# 事件

智能体与用户交互协议 SDK 采用事件驱动的流式架构。事件是智能体与前端通信的基本单位。本节介绍事件类型及其属性。

## EventType 枚举

`EventType` 枚举定义系统中所有可能的事件类型。

```typescript theme={null}
enum EventType {
  TEXT_MESSAGE_START = "TEXT_MESSAGE_START",
  TEXT_MESSAGE_CONTENT = "TEXT_MESSAGE_CONTENT",
  TEXT_MESSAGE_END = "TEXT_MESSAGE_END",
  TOOL_CALL_START = "TOOL_CALL_START",
  TOOL_CALL_ARGS = "TOOL_CALL_ARGS",
  TOOL_CALL_END = "TOOL_CALL_END",
  TOOL_CALL_RESULT = "TOOL_CALL_RESULT",
  STATE_SNAPSHOT = "STATE_SNAPSHOT",
  STATE_DELTA = "STATE_DELTA",
  MESSAGES_SNAPSHOT = "MESSAGES_SNAPSHOT",
  ACTIVITY_SNAPSHOT = "ACTIVITY_SNAPSHOT",
  ACTIVITY_DELTA = "ACTIVITY_DELTA",
  RAW = "RAW",
  CUSTOM = "CUSTOM",
  RUN_STARTED = "RUN_STARTED",
  RUN_FINISHED = "RUN_FINISHED",
  RUN_ERROR = "RUN_ERROR",
  STEP_STARTED = "STEP_STARTED",
  STEP_FINISHED = "STEP_FINISHED",
  REASONING_START = "REASONING_START",
  REASONING_MESSAGE_START = "REASONING_MESSAGE_START",
  REASONING_MESSAGE_CONTENT = "REASONING_MESSAGE_CONTENT",
  REASONING_MESSAGE_END = "REASONING_MESSAGE_END",
  REASONING_MESSAGE_CHUNK = "REASONING_MESSAGE_CHUNK",
  REASONING_END = "REASONING_END",
  REASONING_ENCRYPTED_VALUE = "REASONING_ENCRYPTED_VALUE",
  SUBAGENT_STARTED = "SUBAGENT_STARTED",
  SUBAGENT_FINISHED = "SUBAGENT_FINISHED",
  SUBAGENT_ERROR = "SUBAGENT_ERROR",
}
```

## BaseEvent

所有事件都继承自 `BaseEvent` 类型，它提供各类事件共用的属性。

```typescript theme={null}
type BaseEvent = {
  type: EventType // Discriminator field
  timestamp?: number
  rawEvent?: any
  metadata?: Record<string, any>
}
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `type` | `EventType` | 事件类型（联合类型的判别字段） |
| `timestamp` | `number`（可选） | 事件创建时的时间戳 |
| `rawEvent` | `any`（可选） | 若事件经过转换，则为原始事件数据 |
| `metadata` | `Record<string, any>`（可选） | 附加到事件的额外信息 |

`metadata` 的键名不限，值可为任意 JSON 值，包括 `null`。该对象可以缺省，但存在时不能为 `null`。显式的 `null` 会被解析为缺省。`ag-ui` 键保留给 AG-UI 自用。可通过 `@ag-ui/core` 中的 `mergeMetadata` 将事件元数据合并到消息中，参见[元数据](https://docs.ag-ui.com/concepts/metadata.md)。

## 生命周期事件

这些事件表示智能体运行的生命周期。

### RunStartedEvent

表示智能体开始运行。

```typescript theme={null}
type RunStartedEvent = BaseEvent & {
  type: EventType.RUN_STARTED
  threadId: string
  runId: string
  parentRunId?: string
  input?: RunAgentInput
}
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `threadId` | `string` | 会话线程 ID |
| `runId` | `string` | 智能体运行 ID |
| `parentRunId` | `string`（可选） | （可选）用于分支或回溯的谱系指针。若存在，则指向同一线程中此前的某次运行 |
| `input` | `RunAgentInput`（可选） | （可选）本次运行实际发送给智能体的输入数据，可能省略已在历史中的消息 |

### TokenUsage

运行终止事件携带的可复用令牌用量统计。该结构**仅**包含提供商和模型标签及令牌计数，不含提示词、补全内容、消息或标识符。计数遵循协议的[统计规则](https://docs.ag-ui.com/spec/1.0/events/lifecycle.md#token-usage)。输入和输出计数为总量，缓存与推理计数已计入其中，无需另加。

```typescript theme={null}
type TokenUsage = {
  provider?: string
  model?: string
  inputTokens?: number
  outputTokens?: number
  totalTokens?: number
  reasoningTokens?: number
  cachedInputTokens?: number
  cacheWriteInputTokens?: number
}
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `provider` | `string`（可选） | 报告用量的提供商（例如 `openai`） |
| `model` | `string`（可选） | 产生用量的模型 |
| `inputTokens` | `number`（可选） | 全部输入令牌，包括缓存读写 |
| `outputTokens` | `number`（可选） | 全部输出令牌，包括推理 |
| `totalTokens` | `number`（可选） | `inputTokens` 与 `outputTokens` 之和 |
| `reasoningTokens` | `number`（可选） | 用于推理的输出令牌，计入 `outputTokens` |
| `cachedInputTokens` | `number`（可选） | 从提示词缓存读取的输入令牌，计入 `inputTokens` |
| `cacheWriteInputTokens` | `number`（可选） | 写入提示词缓存的输入令牌，计入 `inputTokens` |

### RunFinishedEvent

表示智能体成功完成运行。

```typescript theme={null}
type RunFinishedEvent = BaseEvent & {
  type: EventType.RUN_FINISHED
  threadId: string
  runId: string
  result?: any
  usage?: TokenUsage[]
}
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `threadId` | `string` | 会话线程 ID |
| `runId` | `string` | 智能体运行 ID |
| `result` | `any`（可选） | 智能体运行的结果数据 |
| `usage` | `TokenUsage[]`（可选） | 本次运行按提供商和模型组合统计的令牌用量（若已报告） |

### RunErrorEvent

表示智能体运行期间出错。

```typescript theme={null}
type RunErrorEvent = BaseEvent & {
  type: EventType.RUN_ERROR
  message: string
  code?: string
  usage?: TokenUsage[]
}
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `message` | `string` | 错误消息 |
| `code` | `string`（可选） | 错误码 |
| `usage` | `TokenUsage[]`（可选） | 已完成的模型调用所产生的部分令牌用量 |

### StepStartedEvent

表示智能体运行中的某个步骤开始。

```typescript theme={null}
type StepStartedEvent = BaseEvent & {
  type: EventType.STEP_STARTED
  stepName: string
}
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `stepName` | `string` | 步骤名称 |

### StepFinishedEvent

表示智能体运行中的某个步骤完成。

```typescript theme={null}
type StepFinishedEvent = BaseEvent & {
  type: EventType.STEP_FINISHED
  stepName: string
}
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `stepName` | `string` | 步骤名称 |

## 文本消息事件

这些事件表示会话中文本消息的生命周期。

### TextMessageStartEvent

表示一条文本消息开始。

```typescript theme={null}
type TextMessageStartEvent = BaseEvent & {
  type: EventType.TEXT_MESSAGE_START
  messageId: string
  role: "assistant"
}
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `messageId` | `string` | 消息的唯一标识符 |
| `role` | `"assistant"` | 角色始终为 "assistant" |

### TextMessageContentEvent

表示流式文本消息中的一个内容片段。

```typescript theme={null}
type TextMessageContentEvent = BaseEvent & {
  type: EventType.TEXT_MESSAGE_CONTENT
  messageId: string
  delta: string // Non-empty string
}
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `messageId` | `string` | 与 TextMessageStartEvent 中的 ID 一致 |
| `delta` | `string` | 文本内容片段（非空） |

### TextMessageEndEvent

表示一条文本消息结束。

```typescript theme={null}
type TextMessageEndEvent = BaseEvent & {
  type: EventType.TEXT_MESSAGE_END
  messageId: string
}
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `messageId` | `string` | 与 TextMessageStartEvent 中的 ID 一致 |

### TextMessageChunkEvent

便捷事件，JS/TS 客户端会自动将其展开为 `TextMessageStart` → `TextMessageContent` → `TextMessageEnd`。

```typescript theme={null}
type TextMessageChunkEvent = BaseEvent & {
  type: EventType.TEXT_MESSAGE_CHUNK
  messageId?: string // required on the first chunk for a message
  role?: "developer" | "system" | "assistant" | "user"
  delta?: string
}
```

行为

* 省略开始和结束事件：客户端会将片段序列转换成标准的开始、内容、结束三段式序列，无需手动发出这些事件。
* 首个片段要求：消息的首个片段必须包含 `messageId`。省略 `role` 时，默认使用 `assistant`。
* 流式传输：具有相同 `messageId` 的后续片段会产生 `TextMessageContent` 事件。当另一条消息开始或流结束时，自动发出 `TextMessageEnd`。

## 工具调用事件

这些事件表示智能体发起的工具调用的生命周期。

### ToolCallStartEvent

表示工具调用开始。

```typescript theme={null}
type ToolCallStartEvent = BaseEvent & {
  type: EventType.TOOL_CALL_START
  toolCallId: string
  toolCallName: string
  parentMessageId?: string
}
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `toolCallId` | `string` | 工具调用的唯一标识符 |
| `toolCallName` | `string` | 被调用的工具名称 |
| `parentMessageId` | `string`（可选） | 父消息 ID |

### ToolCallArgsEvent

表示工具调用的一个参数数据片段。

```typescript theme={null}
type ToolCallArgsEvent = BaseEvent & {
  type: EventType.TOOL_CALL_ARGS
  toolCallId: string
  delta: string
}
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `toolCallId` | `string` | 与 ToolCallStartEvent 中的 ID 一致 |
| `delta` | `string` | 参数数据片段 |

### ToolCallEndEvent

表示工具调用结束。

```typescript theme={null}
type ToolCallEndEvent = BaseEvent & {
  type: EventType.TOOL_CALL_END
  toolCallId: string
}
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `toolCallId` | `string` | 与 ToolCallStartEvent 中的 ID 一致 |

### ToolCallResultEvent

提供工具调用的执行结果。

```typescript theme={null}
type ToolCallResultEvent = BaseEvent & {
  type: EventType.TOOL_CALL_RESULT
  messageId: string
  toolCallId: string
  content: string
  role?: "tool"
}
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `messageId` | `string` | 此结果所属的会话消息 ID |
| `toolCallId` | `string` | 与对应 ToolCallStartEvent 中的 ID 一致 |
| `content` | `string` | 工具执行的实际结果或输出内容 |
| `role` | `"tool"`（可选） | 可选的角色标识符，工具结果通常为 "tool" |

## 状态管理事件

这些事件用于管理智能体状态。

### StateSnapshotEvent

提供智能体状态的完整快照。

```typescript theme={null}
type StateSnapshotEvent = BaseEvent & {
  type: EventType.STATE_SNAPSHOT
  snapshot: any // StateSchema
}
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `snapshot` | `any` | 完整状态快照 |

### StateDeltaEvent

使用 JSON Patch 局部更新智能体状态。

```typescript theme={null}
type StateDeltaEvent = BaseEvent & {
  type: EventType.STATE_DELTA
  delta: any[] // JSON Patch operations (RFC 6902)
}
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `delta` | `any[]` | JSON Patch 操作数组 |

### MessagesSnapshotEvent

提供会话中所有消息的快照。

```typescript theme={null}
type MessagesSnapshotEvent = BaseEvent & {
  type: EventType.MESSAGES_SNAPSHOT
  messages: Message[]
}
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `messages` | `Message[]` | 消息对象数组 |

### ActivitySnapshotEvent

提供一条活动消息的完整快照。

```typescript theme={null}
type ActivitySnapshotEvent = BaseEvent & {
  type: EventType.ACTIVITY_SNAPSHOT
  messageId: string
  activityType: string
  content: Record<string, any>
  replace?: boolean
}
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `messageId` | `string` | 目标 `ActivityMessage` 的标识符 |
| `activityType` | `string` | 活动判别值，例如 `"PLAN"` 或 `"SEARCH"` |
| `content` | `Record<string, any>` | 描述完整活动状态的结构化数据 |
| `replace` | `boolean`（可选） | 默认为 `true`。设为 `false` 时，若已有相同 ID 的消息，则忽略快照 |

### ActivityDeltaEvent

使用 JSON Patch 增量更新活动快照。

```typescript theme={null}
type ActivityDeltaEvent = BaseEvent & {
  type: EventType.ACTIVITY_DELTA
  messageId: string
  activityType: string
  patch: any[] // RFC 6902 JSON Patch operations
}
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `messageId` | `string` | 目标 `ActivityMessage` 的标识符 |
| `activityType` | `string` | 与最新快照一致的活动判别值 |
| `patch` | `any[]` | 应用到结构化活动数据的 JSON Patch 操作 |

## 推理事件

这些事件表示智能体内部推理或思考过程的生命周期。智能体可以通过推理事件向前端展示内部思考过程，并创建以 `"reasoning"` 为角色保存在消息历史中的 `ReasoningMessage` 对象。

### ReasoningStartEvent

表示推理阶段开始。此透传事件会通知订阅者，但不会创建消息。

```typescript theme={null}
type ReasoningStartEvent = BaseEvent & {
  type: EventType.REASONING_START
  messageId: string
}
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `messageId` | `string` | 推理阶段标识符 |

### ReasoningMessageStartEvent

表示推理消息开始，在消息历史中新建 `ReasoningMessage`。

```typescript theme={null}
type ReasoningMessageStartEvent = BaseEvent & {
  type: EventType.REASONING_MESSAGE_START
  messageId: string
  role: "reasoning"
}
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `messageId` | `string` | 消息的唯一标识符 |
| `role` | `"reasoning"` | 角色始终为 "reasoning" |

### ReasoningMessageContentEvent

表示流式推理消息中的一个内容片段。

```typescript theme={null}
type ReasoningMessageContentEvent = BaseEvent & {
  type: EventType.REASONING_MESSAGE_CONTENT
  messageId: string
  delta: string
}
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `messageId` | `string` | 与 ReasoningMessageStartEvent 中的 ID 一致 |
| `delta` | `string` | 推理内容片段 |

### ReasoningMessageEndEvent

表示推理消息结束。

```typescript theme={null}
type ReasoningMessageEndEvent = BaseEvent & {
  type: EventType.REASONING_MESSAGE_END
  messageId: string
}
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `messageId` | `string` | 与 ReasoningMessageStartEvent 中的 ID 一致 |

### ReasoningMessageChunkEvent

便捷事件，JS/TS 客户端会自动将其展开为 `ReasoningMessageStart` → `ReasoningMessageContent` → `ReasoningMessageEnd`。

```typescript theme={null}
type ReasoningMessageChunkEvent = BaseEvent & {
  type: EventType.REASONING_MESSAGE_CHUNK
  messageId?: string // required on the first chunk for a message
  delta?: string
}
```

行为

* 省略开始和结束事件：客户端将片段序列转换为标准的开始、内容、结束三段式序列。
* 首个片段要求：消息的首个片段必须包含 `messageId`。
* 流式传输：具有相同 `messageId` 的后续片段会产生 `ReasoningMessageContent` 事件。当另一条消息开始或流结束时，自动发出 `ReasoningMessageEnd`。

### ReasoningEndEvent

表示推理阶段结束。此透传事件会通知订阅者，但不会修改消息。

```typescript theme={null}
type ReasoningEndEvent = BaseEvent & {
  type: EventType.REASONING_END
  messageId: string
}
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `messageId` | `string` | 推理阶段标识符 |

### ReasoningEncryptedValueEvent

为消息或工具调用附加加密值。发出此事件后，系统按 `entityId` 找到对应实体并设置其 `encryptedValue` 字段。

```typescript theme={null}
type ReasoningEncryptedValueEvent = BaseEvent & {
  type: EventType.REASONING_ENCRYPTED_VALUE
  subtype: "tool-call" | "message"
  entityId: string
  encryptedValue: string
}
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `subtype` | `"tool-call" \| "message"` | 此值所属实体的类型 |
| `entityId` | `string` | 待附加值的工具调用或消息 ID |
| `encryptedValue` | `string` | 要附加至实体的加密值 |

## 子智能体事件

这些事件表示智能体已将任务委派给子智能体，前端可据此标明输出来自哪个子智能体。大多数其他事件类型通过可选的 `subagentRunId` 传递归属信息。

`subagentRunId` 标识**一次调用**，同一子智能体运行两次会得到不同的值，无法用它标识可复用的子智能体定义。完整模型见[子智能体](https://docs.ag-ui.com/concepts/subagents.md)。

### SubagentStartedEvent

宣告一次新的子智能体调用，并指定显示名称。

```typescript theme={null}
type SubagentStartedEvent = BaseEvent & {
  type: EventType.SUBAGENT_STARTED
  subagentRunId: string
  name: string
  description?: string
  parentSubagentRunId?: string
  parentToolCallId?: string
  parentMessageId?: string
}
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `subagentRunId` | `string` | 本次调用的不透明标识符 |
| `name` | `string` | 声明的子智能体名称或类型，用于显示 |
| `description` | `string` | 可选的描述 |
| `parentSubagentRunId` | `string` | 可选的上级子智能体，用于嵌套场景 |
| `parentToolCallId` | `string` | 可选的创建此子智能体的工具调用 |
| `parentMessageId` | `string` | 可选的包含该工具调用的消息 |

### SubagentFinishedEvent

标记子智能体调用完成。

```typescript theme={null}
type SubagentFinishedEvent = BaseEvent & {
  type: EventType.SUBAGENT_FINISHED
  subagentRunId: string
  result?: any
  outcome?: { type: "success" } | { type: "suspended"; interruptIds?: string[] }
}
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `subagentRunId` | `string` | 与 `SubagentStartedEvent` 中的 ID 一致 |
| `result` | `any` | 可选的数据，与 `RunFinishedEvent.result` 对应 |
| `outcome` | `SubagentFinishedOutcome` | 可选的可辨识联合类型。沿用旧版语义，省略表示成功。`{ type: "suspended", interruptIds?: string[] }` 表示子智能体已保存检查点，正等待外部输入。`interruptIds` 列出运行级中断，收到相应答复后即可恢复。 |

### SubagentErrorEvent

标记子智能体调用失败。

```typescript theme={null}
type SubagentErrorEvent = BaseEvent & {
  type: EventType.SUBAGENT_ERROR
  subagentRunId: string
  message: string
  code?: string
}
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `subagentRunId` | `string` | 与 `SubagentStartedEvent` 中的 ID 一致 |
| `message` | `string` | 便于阅读的错误消息 |
| `code` | `string` | 可选的错误码 |

### 其他事件的归属

多数事件类型接受可选的 `subagentRunId`。没有此字段的事件归属于父智能体，因此从未设置此字段的流与引入子智能体之前的行为一致。

`RunStartedEvent`、`RunFinishedEvent` 和 `RunErrorEvent` 描述整次运行，不能指定归属。由于同一快照可包含多个生产者的消息，`MessagesSnapshotEvent` 按消息记录归属。

`StateSnapshotEvent` 和 `StateDeltaEvent` 可以标注归属，用来记录哪个子智能体产生了更新，并不代表状态所有权。状态属于整次运行，所有快照和增量都应用于该运行唯一的状态文档。子智能体没有单独的状态。

订阅者可通过 `onSubagentStartedEvent`、`onSubagentFinishedEvent` 和 `onSubagentErrorEvent` 直接响应生命周期事件。

## 特殊事件

### RawEvent

用于透传外部系统的事件。

```typescript theme={null}
type RawEvent = BaseEvent & {
  type: EventType.RAW
  event: any
  source?: string
}
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `event` | `any` | 原始事件数据 |
| `source` | `string`（可选） | 事件来源 |

### CustomEvent

用于应用专属的自定义事件。

```typescript theme={null}
type CustomEvent = BaseEvent & {
  type: EventType.CUSTOM
  name: string
  value: any
}
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `name` | `string` | 自定义事件名称 |
| `value` | `any` | 事件关联的值 |

## 已弃用事件

> [!WARNING]
>
> `THINKING_*` 事件已弃用，将在 1.0.0 版本中移除。
> 新实现应改用 `REASONING_*` 事件。

### 思考事件（已弃用）

以下事件类型已弃用。

| 已弃用事件 | 替代项 |
| - | - |
| `THINKING_START` | `REASONING_START` |
| `THINKING_END` | `REASONING_END` |
| `THINKING_TEXT_MESSAGE_START` | `REASONING_MESSAGE_START` |
| `THINKING_TEXT_MESSAGE_CONTENT` | `REASONING_MESSAGE_CONTENT` |
| `THINKING_TEXT_MESSAGE_END` | `REASONING_MESSAGE_END` |

详细迁移指引见[推理迁移](https://docs.ag-ui.com/concepts/reasoning.md#migration-from-thinking-events)。

## 事件架构

SDK 使用 Zod 架构验证事件。

```typescript theme={null}
const EventSchemas = z.discriminatedUnion("type", [
  TextMessageStartEventSchema,
  TextMessageContentEventSchema,
  TextMessageEndEventSchema,
  ToolCallStartEventSchema,
  ToolCallArgsEventSchema,
  ToolCallEndEventSchema,
  ToolCallResultEventSchema,
  StateSnapshotEventSchema,
  StateDeltaEventSchema,
  MessagesSnapshotEventSchema,
  ActivitySnapshotEventSchema,
  ActivityDeltaEventSchema,
  RawEventSchema,
  CustomEventSchema,
  RunStartedEventSchema,
  RunFinishedEventSchema,
  RunErrorEventSchema,
  StepStartedEventSchema,
  StepFinishedEventSchema,
  ReasoningStartEventSchema,
  ReasoningMessageStartEventSchema,
  ReasoningMessageContentEventSchema,
  ReasoningMessageEndEventSchema,
  ReasoningMessageChunkEventSchema,
  ReasoningEndEventSchema,
  ReasoningEncryptedValueEventSchema,
])
```

这既支持运行时事件验证，也支持 TypeScript 类型推断。

### ToolCallChunkEvent

便捷事件，JS/TS 客户端会自动将其展开为 `ToolCallStart` → `ToolCallArgs` → `ToolCallEnd`。

```typescript theme={null}
type ToolCallChunkEvent = BaseEvent & {
  type: EventType.TOOL_CALL_CHUNK
  toolCallId?: string // required on the first chunk for a tool call
  toolCallName?: string // required on the first chunk for a tool call
  parentMessageId?: string
  delta?: string
}
```

行为

* 省略开始和结束事件：客户端将片段序列转换为标准的开始、参数、结束三段式序列。
* 首个片段要求：首个片段必须同时包含 `toolCallId` 和 `toolCallName`。若提供了 `parentMessageId`，则会传递给 `ToolCallStart`。
* 流式传输：具有相同 `toolCallId` 的后续片段会产生 `ToolCallArgs`。工具调用变化或流结束时，自动发出 `ToolCallEnd`。


本文档使用开发者文档平台 [Mintlify](https://mintlify.com) 构建和托管。