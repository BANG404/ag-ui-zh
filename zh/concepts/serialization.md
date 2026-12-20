# 序列化

> 序列化 AG-UI 事件流，以便恢复历史、创建分支和压缩记录

# 序列化

AG-UI 的序列化机制提供了标准方法，用于持久化和恢复驱动智能体与界面会话的事件流。借助序列化事件流可以实现以下功能。

* 在重新加载或重新连接后恢复聊天历史和界面状态
* 连接正在运行的智能体并继续接收事件
* 从此前的任意一次运行创建分支（时间回溯）
* 压缩存储的历史记录，在保留语义的同时减小体积

本页通过示例介绍序列化模型、更新后的事件字段和实际使用模式。

## 核心概念

* 流序列化。将完整事件历史与 JSON 等可移植表示形式相互转换，以便存入数据库、文件或日志。
* 事件压缩。在保留语义的同时将冗长的事件流精简为快照，例如合并内容片段、将增量整合进快照。
* 运行谱系。使用 `parentRunId` 跟踪对话分支，形成类似 Git 的只追加日志，支持时间回溯和探索不同路径。

## 更新后的事件字段

`RunStarted` 事件增加了以下可选字段。

```ts theme={null}
type RunStartedEvent = BaseEvent & {
  type: EventType.RUN_STARTED
  threadId: string
  runId: string
  /** Parent for branching/time travel within the same thread */
  parentRunId?: string
  /** Exact agent input for this run (may omit messages already in history) */
  input?: AgentInput
}
```

借助这些字段，实现方可以跟踪谱系，准确记录传给智能体的输入，无需依赖先前记录的消息。

## 事件压缩

压缩可以减少事件流中的冗余，同时保持可观察结果一致。典型实现会提供以下工具函数。

```ts theme={null}
declare function compactEvents(events: BaseEvent[]): BaseEvent[]
```

常见的压缩规则如下。

* 消息流。将 `TEXT_MESSAGE_*` 序列合并为单个消息快照，拼接同一消息相邻的 `TEXT_MESSAGE_CONTENT`。
* 推理流。以相同方式拼接同一推理消息的 `REASONING_MESSAGE_CONTENT`。
* 工具调用。将工具调用的开始、内容和结束事件合为一条紧凑的记录。
* 状态。将连续的 `STATE_DELTA` 事件合并为单个最终 `STATE_SNAPSHOT`，丢弃被覆盖的更新。
* 运行输入规范化。从 `RunStarted.input.messages` 中移除事件流中先前已出现的消息。

## 分支与时间回溯

在 `RunStarted` 事件上设置 `parentRunId` 即可建立类似 Git 的谱系。事件流成为不可变的只追加日志，每次运行都可以从任意一次既往运行分支。

```mermaid theme={null}
gitGraph
    commit id: "run1"
    commit id: "run2"
    branch alternative
    checkout alternative
    commit id: "run3 (parent run2)"
    commit id: "run4"
    checkout main
    commit id: "run5 (parent run2)"
    commit id: "run6"
```

优点

* 同一份序列化日志可容纳多个分支
* 历史不可变，只能追加
* 可以确定性地回溯到任意时点

## 示例

### 基本序列化

```ts theme={null}
// Serialize event stream
const events: BaseEvent[] = [...];
const serialized = JSON.stringify(events);

await storage.save(threadId, serialized);

// Restore and compact later
const restored = JSON.parse(await storage.load(threadId));
const compacted = compactEvents(restored);
```

### 事件压缩

处理前

```ts theme={null}
[
  { type: "TEXT_MESSAGE_START", messageId: "msg1", role: "user" },
  { type: "TEXT_MESSAGE_CONTENT", messageId: "msg1", delta: "Hello " },
  { type: "TEXT_MESSAGE_CONTENT", messageId: "msg1", delta: "world" },
  { type: "TEXT_MESSAGE_END", messageId: "msg1" },
  { type: "STATE_DELTA", patch: { op: "add", path: "/foo", value: 1 } },
  { type: "STATE_DELTA", patch: { op: "replace", path: "/foo", value: 2 } },
]
```

处理后

```ts theme={null}
[
  {
    type: "MESSAGES_SNAPSHOT",
    messages: [{ id: "msg1", role: "user", content: "Hello world" }],
  },
  {
    type: "STATE_SNAPSHOT",
    state: { foo: 2 },
  },
]
```

### 通过 `parentRunId` 创建分支

```ts theme={null}
// Original run
{
  type: "RUN_STARTED",
  threadId: "thread1",
  runId: "run1",
  input: { messages: ["Tell me about Paris"] },
}

// Branch from run1
{
  type: "RUN_STARTED",
  threadId: "thread1",
  runId: "run2",
  parentRunId: "run1",
  input: { messages: ["Actually, tell me about London instead"] },
}
```

### 规范化的输入

```ts theme={null}
// First run includes full message
{
  type: "RUN_STARTED",
  runId: "run1",
  input: { messages: [{ id: "msg1", role: "user", content: "Hello" }] },
}

// Second run omits already‑present message
{
  type: "RUN_STARTED",
  runId: "run2",
  input: { messages: [{ id: "msg2", role: "user", content: "How are you?" }] },
  // msg1 omitted; it already exists in history
}
```

## 元数据

事件和消息可携带 [`metadata`](https://docs.ag-ui.com/concepts/metadata) 对象。它也是序列化内容的一部分，请一并持久化，否则重放的事件流会丢失令牌用量、追踪 ID 以及生产方附加的其他信息。

持久化时需注意两点。

* **压缩会合并元数据。** 合并增量时也会合并其元数据，最后写入的值优先。顺序方面的注意事项详见[事件压缩](#event-compaction)和[压缩参考](https://docs.ag-ui.com/sdk/js/client/compaction.md)。
* **二进制格式的表示范围比 JSON 小。** protobuf 使用 `google.protobuf.Struct` 表示元数据，能保留空值、数组和嵌套对象，但数字采用 IEEE-754 双精度格式，超过 2^53 的整数会损失精度，部分事件类型也完全没有对应的 protobuf 表示。JSON 往返传输能完整保留所有内容，归档存储建议优先使用 JSON。

## 实现说明

* 提供 SDK 辅助函数，支持压缩、序列化和反序列化。
* 按只追加方式存储事件流，尽量采用增量写入。
* 持久化长历史时考虑使用压缩。
* 为 `threadId`、`runId` 和时间戳添加索引以加快检索。

## 另请参阅

* 相关概念包括[事件](https://docs.ag-ui.com/concepts/events.md)、[元数据](https://docs.ag-ui.com/concepts/metadata.md)和[状态管理](https://docs.ag-ui.com/concepts/state.md)
* 相关 SDK 内容包括 TypeScript 编码器与核心事件类型


本文档使用开发者文档平台 [Mintlify](https://mintlify.com) 构建并托管。