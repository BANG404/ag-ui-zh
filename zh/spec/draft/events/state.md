# 状态

> 共享状态与会话的整体替换和补丁修改 — 草案

> [!WARNING]
>
> **草案。** 这是 AG-UI 下一版本（1.1）的工作草案，内容仍可能变化，目前尚无 SDK 实现。当前正式版为 [1.0](https://docs.ag-ui.com/spec/1.0.md)，草案的变化见[主要变更](https://docs.ag-ui.com/spec/draft/changelog.md)。

状态是智能体与应用共同保持同步的值，如计划、表单或正在编写的文档。传输遵循[快照与增量模式](https://docs.ag-ui.com/spec/draft/basic/patterns/snapshots.md)，本页补充状态及会话快照的专属规则。

## 事件

### `STATE_SNAPSHOT`

整体替换智能体状态。增量无法表达变化或需要重新同步时发送。消费方必须用 `snapshot` 替换状态，不得合并。

### `STATE_DELTA`

使用 RFC 6902 补丁修改当前状态。基准为消费方当前状态，运行开始时来自输入的 `state`，随后取决于本次运行的快照和增量。[通用模式](https://docs.ag-ui.com/spec/draft/basic/patterns/snapshots.md)关于补丁原子应用、开放操作、失败处理和重新同步的规则全部适用。

### `MESSAGES_SNAPSHOT`

按顺序列出生产方拥有的完整消息集合。

由于消费方可能保留生产方不跟踪的消息，需要在会话范围内按以下规则对齐。

* 快照消息按 ID *原位*替换消费方已有副本，保留原位置。首次遇到的消息按快照顺序追加。因此快照仅决定新消息的顺序，不会重排已有消息。
* 生产方声明的是完整集合，因此消费方持有而快照*缺少*的消息会被删除。**例外**是生产方无法得知的客户端专有内容，即从不发给生产方的[活动](https://docs.ag-ui.com/spec/draft/events/activity.md)消息，以及多数生产方不跟踪的推理消息。
* 该例外按角色分别生效，并自动撤销。若快照包含任意活动消息，就视为声明了完整活动集合，消费方删除快照中没有的活动消息。推理消息同理。

快照覆盖整个会话，本身没有 `subagentRunId`。每条消息的归属由快照内的消息自行确定。

## 跨运行行为

状态在同一线程的运行间保持，直到被事件替换。下次运行将它作为初值送回，使双方保持一致。消息也会持续累积，生产方可用 `MESSAGES_SNAPSHOT` 整体重述累积结果。

## 消息流

```mermaid theme={null}
sequenceDiagram
    participant Agent
    participant Application

    Agent->>Application: STATE_SNAPSHOT {"draft": {"sections": []}}
    Agent->>Application: STATE_DELTA (add /draft/sections/0)
    Agent->>Application: STATE_DELTA (replace /draft/sections/0/status)
    Agent->>Application: RUN_FINISHED
    Application->>Agent: next RunAgentInput (state: the current value)
```

## 数据类型

[`StateSnapshotEvent`](https://docs.ag-ui.com/spec/draft/schema#statesnapshotevent)、[`StateDeltaEvent`](https://docs.ag-ui.com/spec/draft/schema#statedeltaevent) 和 [`MessagesSnapshotEvent`](https://docs.ag-ui.com/spec/draft/schema#messagessnapshotevent) 由[模式参考](https://docs.ag-ui.com/spec/draft/schema.md)定义。[`State`](https://docs.ag-ui.com/spec/draft/schema#state) 可为任意 JSON 值，不限于对象。增量使用 [`JsonPatch`](https://docs.ag-ui.com/spec/draft/schema#jsonpatch)。

## 错误处理

补丁结构错误会终止运行。格式正确但无法应用时，按[通用模式](https://docs.ag-ui.com/spec/draft/basic/patterns/snapshots.md#when-a-patch-does-not-apply)警告并跳过。

## 安全注意事项

状态事件相当于远程写入应用状态。应用在渲染、执行或授权等操作前必须校验读取的值，如同校验任何跨越信任边界的输入。生产方也不应在状态中存放秘密，因为状态每次运行都要经消费方往返传递。


本文档由开发者文档平台 [Mintlify](https://mintlify.com) 构建并托管。