# 活动

> 在消息序列中保留位置、由界面以独立组件渲染的结构化进度 — 草案

> [!WARNING]
>
> **草案。** 这是 AG-UI 下一版本（1.1）的工作草案，内容仍可能变化，目前尚无 SDK 实现。当前正式版为 [1.0](https://docs.ag-ui.com/spec/1.0.md)，草案的变化见[主要变更](https://docs.ag-ui.com/spec/draft/changelog.md)。

活动用于表达会话内容之外的结构化进度，例如正在搜索、逐项完成清单，或在界面中以独立组件呈现的步骤。活动作为消息保留在序列中的位置，内容为对象而非文本。

## 事件

活动采用[快照与增量模式](https://docs.ag-ui.com/spec/draft/basic/patterns/snapshots.md)，按活动消息划分范围，通过 `messageId` 匹配。

### `ACTIVITY_SNAPSHOT`

创建或替换一条活动消息。

```json theme={null}
{
  "type": "ACTIVITY_SNAPSHOT",
  "messageId": "act-1",
  "activityType": "web_search",
  "content": { "query": "…", "found": 3 }
}
```

* `activityType` 是开放字符串，取值由生产方决定。消费方必须容许无法识别的类型。
* 若消费方未见过该 `messageId`，则在快照到达时的序列位置新建活动消息。
* 已有活动收到快照时默认替换内容及 `activityType`。`replace` 可选，缺省即替换，这是规范要求。显式 `replace: false` 要求保留已有消息的内容*和* `activityType`，仅在新建消息时使用快照值，不进行合并。
* 替换针对*内容*，既有元数据仍按[元数据规则](https://docs.ag-ui.com/spec/draft/basic/metadata.md)持续合并。归属是例外，替换快照会重建活动，因此消息的 `subagentRunId` 采用快照的值，快照缺省时消息也移除该字段。
* 已有活动收到 `replace: false` 的快照时保持原归属，快照归属必须与之相符。生产方义务与[子智能体规则](https://docs.ag-ui.com/spec/draft/events/subagents.md)中流式延续相同。消费方则只需保留原归属，无需像遇到流式延续冲突那样强制拒绝。

### `ACTIVITY_DELTA`

按 RFC 6902 补丁修改一条活动消息的内容。增量的 `activityType` 替换原类型，因此可以改变活动类型。该字段必填，不想改变类型时必须重复当前值。

* 生产方不得为尚未通过快照创建的活动消息发送增量。快照提供[模式](https://docs.ag-ui.com/spec/draft/basic/patterns/snapshots.md)要求的基准。
* 增量指向不存在的消息或非活动消息时，消费方跳过该增量，应发出警告，不得让运行失败。
* 补丁应用后的结果必须仍是对象。模式规定 `content` 为对象，生产方不得通过替换根等操作改变这一点。消费方无须检测此违规。
* 补丁失败按[通用模式](https://docs.ag-ui.com/spec/draft/basic/patterns/snapshots.md#when-a-patch-does-not-apply)处理，使用同一 `messageId` 的新快照重新同步。

## 会话中的活动消息

活动消息在历史中固定使用 `activity` 角色，仅供消费方渲染。消费方必须在发送[运行输入](https://docs.ag-ui.com/spec/draft/basic/run-input.md)前从 `messages` 中移除活动消息。`MESSAGES_SNAPSHOT` 如何保留活动消息见该[事件](https://docs.ag-ui.com/spec/draft/events/state.md#messages_snapshot)的说明。

## 消息流

```mermaid theme={null}
sequenceDiagram
    participant Agent
    participant UI

    Agent->>UI: ACTIVITY_SNAPSHOT (act-1, "web_search", {query, found: 0})
    Note over UI: search widget appears
    Agent->>UI: ACTIVITY_DELTA (act-1, replace /found → 3)
    Agent->>UI: ACTIVITY_DELTA (act-1, add /results/0 …)
    Note over UI: widget updates in place
```

## 数据类型

[`ActivitySnapshotEvent`](https://docs.ag-ui.com/spec/draft/schema#activitysnapshotevent)、[`ActivityDeltaEvent`](https://docs.ag-ui.com/spec/draft/schema#activitydeltaevent) 和 [`ActivityMessage`](https://docs.ag-ui.com/spec/draft/schema#activitymessage) 由[模式参考](https://docs.ag-ui.com/spec/draft/schema.md)定义。由于内容是对象而非字符串，[`ActivityMessage`](https://docs.ag-ui.com/spec/draft/schema#activitymessage) 单独定义，不组合基础消息。

## 错误处理

活动事件格式错误属于已知值格式错误，必须终止。若目标消息不存在或不是活动消息，或格式正确的补丁无法应用，则按上述规则警告并跳过。两者都可能造成双方对活动的理解不一致，生产方可用下一份快照修复。


本文档由开发者文档平台 [Mintlify](https://mintlify.com) 构建并托管。