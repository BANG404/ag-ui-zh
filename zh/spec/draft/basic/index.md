# 事件模型

> 事件信封、通用字段、标识符和事件全览 — 草案

> [!WARNING]
>
> **草案。** 这是 AG-UI 下一版本（1.1）的工作草案，内容仍可能变化，目前尚无 SDK 实现。当前正式版为 [1.0](https://docs.ag-ui.com/spec/1.0.md)，草案的变化见[主要变更](https://docs.ag-ui.com/spec/draft/changelog.md)。

无论使用哪些功能，所有实现均遵循以下基础协议。

* **事件模型**（本页）说明事件共用的信封、通用字段和关联标识符。
* **[运行输入](https://docs.ag-ui.com/spec/draft/basic/run-input.md)** 是唯一反向传递的消息。
* **[元数据](https://docs.ag-ui.com/spec/draft/basic/metadata.md)** 说明各类对象的开放信息通道及合并规则。
* **[能力](https://docs.ag-ui.com/spec/draft/basic/capabilities.md)** 说明智能体在运行前的声明及其约束。
* **[事件模式](https://docs.ag-ui.com/spec/draft/basic/patterns.md)** 说明如何把事件组成流。
* **[传输](https://docs.ag-ui.com/spec/draft/basic/transports.md)** 说明如何分帧和传递流。
* **[处理模型](https://docs.ag-ui.com/spec/draft/basic/processing.md)** 说明消费方如何处理无法识别的内容。
* **[版本与兼容性](https://docs.ag-ui.com/spec/draft/basic/versioning.md)** 说明如何与新旧版本的对端通信。

所有实现必须支持事件模型和事件模式。运行生命周期以外的[事件族](https://docs.ag-ui.com/spec/draft/events.md)属于可选功能，生产方按需发送。

## 事件

每个事件都是一个 JSON 对象，共用模式中定义为 `BaseEvent` 的信封。

* `type` 必填。判别字段，取 `EventType` 的 31 个值之一。规范的所有规则都通过它关联到事件。
* `timestamp` 可选。事件创建时间，惯例是自 Unix 纪元起的毫秒数。仅供参考，消费方不得用它排序，协议以到达顺序为准。
* `rawEvent` 可选。转换前的提供方原生事件，原样保留。消费方不得据此推导协议行为。
* `metadata` 可选。见[通用字段](#general-fields)。

可归于子智能体的事件另有可选字段 `subagentRunId`（模式中的 `Attributable`），受[子智能体规则](https://docs.ag-ui.com/spec/draft/events/subagents.md)约束。运行级事件 `RUN_STARTED`、`RUN_FINISHED`、`RUN_ERROR` 和 `MESSAGES_SNAPSHOT` 描述整个运行或会话，不带归属信息。

## 通用字段

### `metadata`

开放通道允许任意键及任意 JSON 值。同一条目各事件的元数据逐键累积，后写覆盖先写，不递归。各事件族有自己的合并目标，`ag-ui` 为保留键。详见[元数据](https://docs.ag-ui.com/spec/draft/basic/metadata.md)。

### 缺省字段必须省略

可选字段没有值时必须省略，不得发送 `null`。

所有可选字段都遵守此规则，包括可承载任意 JSON 的 `rawEvent`、`RUN_FINISHED.result` 和 `forwardedProps`。整个可选字段为 `null` 时必须省略。必填 JSON 载荷可以为 `null`，例如 `CUSTOM.value` 和 `STATE_SNAPSHOT.snapshot`。

> [!NOTE]
>
> 这关系到兼容性。消费方一旦接受两种写法，就必须处处等同处理，发布后还要永久兼容。因此协议只采用所有实现都能表达的一种写法。

*键开放的对象内部*的 `null` 值（如元数据值或 `state` 内的值）是数据，必须保留。只有用 `null` 代替整个缺省字段才被禁止。

如果已发布的协议允许某些可选位置使用 `null`，由兼容层处理，见[版本与兼容性](https://docs.ag-ui.com/spec/draft/basic/versioning.md)。

## 标识符

* `threadId` 标识会话，由应用生成，跨运行保持不变。
* `runId` 标识一次运行，同一线程的其他运行不得复用。
* `messageId` 标识消息，后续运行的快照可按此 ID 重述该消息，因此它在线程内必须唯一。
* `toolCallId` 标识一次工具调用，将结果和相关中断关联到该调用。
* `subagentRunId` 是一次子智能体*调用*的不透明句柄，不能作为定义名称复用。调用同一子智能体两次会得到两个不同的值。

所有标识符都是不透明字符串，消费方不得解析其内部结构。

## 事件一览

共 8 个事件族，31 种事件。

| 事件族 | 事件 | 模式 |
| - | - | - |
| [运行与步骤](https://docs.ag-ui.com/spec/draft/events/lifecycle.md) | `RUN_STARTED` `RUN_FINISHED` `RUN_ERROR` `STEP_STARTED` `STEP_FINISHED` | 生命周期 |
| [文本消息](https://docs.ag-ui.com/spec/draft/events/text-messages.md) | `TEXT_MESSAGE_START` `TEXT_MESSAGE_CONTENT` `TEXT_MESSAGE_END` `TEXT_MESSAGE_CHUNK` | [流式传输](https://docs.ag-ui.com/spec/draft/basic/patterns/streaming.md) |
| [工具调用](https://docs.ag-ui.com/spec/draft/events/tool-calls.md) | `TOOL_CALL_START` `TOOL_CALL_ARGS` `TOOL_CALL_END` `TOOL_CALL_CHUNK` `TOOL_CALL_RESULT` | [流式传输](https://docs.ag-ui.com/spec/draft/basic/patterns/streaming.md) |
| [推理](https://docs.ag-ui.com/spec/draft/events/reasoning.md) | `REASONING_START` `REASONING_END` `REASONING_MESSAGE_START` `REASONING_MESSAGE_CONTENT` `REASONING_MESSAGE_END` `REASONING_MESSAGE_CHUNK` `REASONING_ENCRYPTED_VALUE` | [流式传输](https://docs.ag-ui.com/spec/draft/basic/patterns/streaming.md) |
| [状态](https://docs.ag-ui.com/spec/draft/events/state.md) | `STATE_SNAPSHOT` `STATE_DELTA` `MESSAGES_SNAPSHOT` | [快照与增量](https://docs.ag-ui.com/spec/draft/basic/patterns/snapshots.md) |
| [活动](https://docs.ag-ui.com/spec/draft/events/activity.md) | `ACTIVITY_SNAPSHOT` `ACTIVITY_DELTA` | [快照与增量](https://docs.ag-ui.com/spec/draft/basic/patterns/snapshots.md) |
| [子智能体](https://docs.ag-ui.com/spec/draft/events/subagents.md) | `SUBAGENT_STARTED` `SUBAGENT_FINISHED` `SUBAGENT_ERROR` | 生命周期 |
| [透传](https://docs.ag-ui.com/spec/draft/events/passthrough.md) | `RAW` `CUSTOM` | 独立 |

## 模式

协议的完整结构由 [`/spec/draft/schema.json`](https://docs.ag-ui.com/spec/draft/schema.json) 中的 JSON Schema 定义，并以它为准。TypeScript、Python 和 .NET 模型均据此生成，本文只引用其中定义的字段，不重复定义结构。

排序、生命周期、归属、错误处理和兼容性属于行为，模式无法表达，由本文规定。若结构描述有出入，以模式为准，并视为本文有误。


本文档由开发者文档平台 [Mintlify](https://mintlify.com) 构建并托管。