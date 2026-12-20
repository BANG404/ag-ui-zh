# 流压缩

> 使用 compactEvents 工具函数精简冗长的流式序列

# compactEvents

`compactEvents` 在保留语义的前提下精简事件数组中的冗长流式序列。可在持久化前缩小日志，或简化服务器发送事件（SSE）流的后处理。

```ts theme={null}
import { compactEvents, EventType, type BaseEvent } from "@ag-ui/client"

const compacted: BaseEvent[] = compactEvents(events)
```

## API

```ts theme={null}
function compactEvents(events: BaseEvent[]): BaseEvent[]
```

## 功能

* 文本消息：按相同的 `messageId` 将 `TEXT_MESSAGE_START` → `TEXT_MESSAGE_CONTENT*` → `TEXT_MESSAGE_END` 分组，把所有 `delta` 片段拼接为一个 `TEXT_MESSAGE_CONTENT` 事件。
* 推理消息：同样按相同的 `messageId` 将 `REASONING_MESSAGE_START` → `REASONING_MESSAGE_CONTENT*` → `REASONING_MESSAGE_END` 分组，合并成一个 `REASONING_MESSAGE_CONTENT` 事件。`REASONING_START`、`REASONING_END` 和 `REASONING_ENCRYPTED_VALUE` 保持原样。
* 工具调用：按相同的 `toolCallId` 将 `TOOL_CALL_START` → `TOOL_CALL_ARGS*` → `TOOL_CALL_END` 分组，把所有 `delta` 片段拼接为一个 `TOOL_CALL_ARGS` 事件。
* 交错事件：开始与结束之间穿插的事件会移至该序列之后，保证流式区块连续。每个区块仍处于对应流开始的位置，重叠的流因此保持开启顺序。`MESSAGES_SNAPSHOT` 保留在到达时的位置，其前后的增量不会合并。
* 透传：其他所有事件（状态、自定义事件等）保持不变。

## 示例

压缩前

```ts theme={null}
[
  { type: EventType.TEXT_MESSAGE_START, messageId: "m1", role: "assistant" },
  { type: EventType.TEXT_MESSAGE_CONTENT, messageId: "m1", delta: "Hello" },
  { type: EventType.TEXT_MESSAGE_CONTENT, messageId: "m1", delta: " " },
  { type: EventType.CUSTOM, name: "thinking" },
  { type: EventType.TEXT_MESSAGE_CONTENT, messageId: "m1", delta: "world" },
  { type: EventType.TEXT_MESSAGE_END, messageId: "m1" },
]
```

压缩后

```ts theme={null}
[
  { type: EventType.TEXT_MESSAGE_START, messageId: "m1", role: "assistant" },
  { type: EventType.TEXT_MESSAGE_CONTENT, messageId: "m1", delta: "Hello world" },
  { type: EventType.TEXT_MESSAGE_END, messageId: "m1" },
  { type: EventType.CUSTOM, name: "thinking" },
]
```

推理消息和工具调用分别对 `REASONING_MESSAGE_CONTENT` 和 `TOOL_CALL_ARGS` 片段进行类似的压缩。

## 适用场景

* 持久化事件历史（以更少的帧保存相同语义）
* 为分析或导出准备快照
* 减少测试或调试输出中的干扰信息

## 元数据

合并一连串增量事件时，系统也会逐键合并它们的[元数据](https://docs.ag-ui.com/concepts/metadata.md)，最后写入的值优先，因此压缩流与原始流产生相同的元数据。压缩后，开始事件会先发出，因此不论来自后续增量还是重放的开始事件，首个增量之后到达的元数据都会按到达顺序附在合并后的事件上。

压缩会调整事件位置，让每条流的事件集中于它的起始位置，从而在重放时按原顺序创建消息。即使两个并行工具调用的结束顺序与开始顺序相反，它们在助手消息的 `toolCalls` 数组中仍保持原顺序，各自携带自己的元数据。穿插的事件会在该流之后发出，唯一例外是 `MESSAGES_SNAPSHOT`。它会重新声明消息，因此各条未结束的流都会先发出在它之前交付的内容，其余内容在它之后发出。两侧的增量不会合并。

## 注意事项与限制

* 此工具专门处理消息流和工具调用流，不修改状态事件（`STATE_SNAPSHOT` / `STATE_DELTA`），也不生成消息快照。
* 背景信息及更广泛的模式（分支、规范化）见[序列化](https://docs.ag-ui.com/concepts/serialization.md)。


本文档使用开发者文档平台 [Mintlify](https://mintlify.com) 构建和托管。