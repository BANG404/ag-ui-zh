# 快照与增量

> 变化值的传输方式，整体替换与 JSON Patch 修改 — 草案

> [!WARNING]
>
> **草案。** 这是 AG-UI 下一版本（1.1）的工作草案，内容仍可能变化，目前尚无 SDK 实现。当前正式版为 [1.0](https://docs.ag-ui.com/spec/1.0.md)，草案的变化见[主要变更](https://docs.ag-ui.com/spec/draft/changelog.md)。

生产方有时报告的是持续变化的值，例如智能体状态、活动内容或会话本身。这些值通过**快照**整体替换，通过**增量**修改。

涉及[状态](https://docs.ag-ui.com/spec/draft/events/state.md)（`STATE_SNAPSHOT`、`STATE_DELTA`）、会话（`MESSAGES_SNAPSHOT`）和[活动](https://docs.ag-ui.com/spec/draft/events/activity.md)（`ACTIVITY_SNAPSHOT`、`ACTIVITY_DELTA`）三类。本页说明共性，具体替换或修改对象见对应事件族页面。

## 快照

快照携带完整值。消费方必须用它整体替换本地副本，不得合并，除非快照通过事件族定义的字段明确选择不替换（唯一情况是[活动](https://docs.ag-ui.com/spec/draft/events/activity.md)的 `replace: false`）。无论是否采用，快照都标志新的基准时刻，之前的增量不再重放。

生产方随时可以发送快照。如果不能保证双方基准一致，例如发生错误后、遇到增量无法表达的内容后或继续旧线程的运行开始时，应发送快照。

## 增量

增量按 [RFC 6902](https://datatracker.ietf.org/doc/html/rfc6902) JSON Patch 修改当前值。操作数组按顺序原子执行，任何操作失败都保持文档原状。

* 增量作用于消费方当前值，即最近一次快照叠加此后所有增量的结果。运行的初始状态是输入的 `state`，[未提供时](https://docs.ag-ui.com/spec/draft/basic/run-input.md#state)为空对象。
* 生产方不得在消费方没有基准时发送增量。何为基准取决于事件族，状态以输入为基准，活动则要等首次快照。
* 模式明确将补丁操作定义为开放对象。RFC 6902 未定义的成员也合法，[处理模型](https://docs.ag-ui.com/spec/draft/basic/processing.md)不得剔除。

## 补丁无法应用时

结构合法不保证补丁能应用。格式正确的操作也可能指向不存在的路径，RFC 6902 将其留给应用方处理。补丁不是数组、操作缺少必填成员或成员类型错误，属于已知值格式错误，必须终止。若 `op` 是 RFC 6902 未定义的操作，则视为未识别的判别联合成员，按[处理模型](https://docs.ag-ui.com/spec/draft/basic/processing.md)的列表规则发出警告并移除该元素，运行继续。格式正确却无法应用的补丁另按以下规则处理。

* 消费方不得保留部分应用的结果，RFC 6902 要求原子性。
* 消费方必须明确报告失败，警告应指出失败内容和原因，足以诊断。可保留原值并继续运行。
* `test` 操作失败同样表示补丁无法应用，消费方保留原值。

此时双方的值可能已不一致。生产方发现或无法排除此情况时应通过快照重新同步。无论此前跳过了什么，消费方都必须采用下一个快照，以便恢复。

## 消息流

```mermaid theme={null}
sequenceDiagram
    participant Producer
    participant Consumer

    Producer->>Consumer: STATE_SNAPSHOT {"items": []}
    Producer->>Consumer: STATE_DELTA add /items/0
    Producer->>Consumer: STATE_DELTA replace /items/0/status
    Note over Consumer: a delta fails to apply → warn, keep prior value
    Producer->>Consumer: STATE_SNAPSHOT (resynchronises)
```

## 数据类型

补丁结构（[`JsonPatch`](https://docs.ag-ui.com/spec/draft/schema#jsonpatch)、各项操作和 [`JsonPointer`](https://docs.ag-ui.com/spec/draft/schema#jsonpointer)）由[模式参考](https://docs.ag-ui.com/spec/draft/schema.md)依据 RFC 6902 定义。


本文档由开发者文档平台 [Mintlify](https://mintlify.com) 构建并托管。