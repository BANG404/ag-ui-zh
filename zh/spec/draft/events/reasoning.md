# 推理

> 流式传递模型思考过程，往返传递不得公开的内容 — 草案

> [!WARNING]
>
> **草案。** 这是 AG-UI 下一版本（1.1）的工作草案，内容仍可能变化，目前尚无 SDK 实现。当前正式版为 [1.0](https://docs.ag-ui.com/spec/1.0.md)，草案的变化见[主要变更](https://docs.ag-ui.com/spec/draft/changelog.md)。

推理是模型回答前的思考过程。生产方以流式方式发送，方便界面展示进度。若提供方对真实思维链保密，生产方会传递加密产物，消费方只能存储和回传，无法读取。

## 用户交互模型

推理通常与会话分开呈现，默认折叠，以思考样式显示。协议不规定展示方式，消费方可完全隐藏推理。

## 事件

### 推理区间（`REASONING_START` 和 `REASONING_END`）

推理区间划定一段思考过程，由 `REASONING_START` 开启，`REASONING_END` 关闭，通过 `messageId` 匹配。一个区间可以包含多条推理消息。

* 生产方不得用已开启的 `messageId` 重开区间，必须在运行结束前关闭所有已开启的区间，不得关闭未开启的区间。
* 区间标识符不划分命名空间，区间内的推理消息各有自己的 `messageId`。

### 推理消息

推理消息遵循[流式模式](https://docs.ag-ui.com/spec/draft/basic/patterns/streaming.md)。`REASONING_MESSAGE_START` 开启消息（`role` 固定为 `reasoning`），`REASONING_MESSAGE_CONTENT` 追加内容，`REASONING_MESSAGE_END` 关闭，均通过 `messageId` 匹配。简写为 `REASONING_MESSAGE_CHUNK`，首块必须携带 `messageId`。规则与文本消息完全相同。

无论区间还是推理消息，消费方都必须检测违反这些规则的情况，并让运行失败。

* `REASONING_MESSAGE_CONTENT` 或 `REASONING_MESSAGE_END` 指向未开启的消息时，片段无所依附，消费方不得凭空创建消息。与文本消息一样，必须拒绝。
* `REASONING_END` 指向未开启的区间或 `REASONING_START` 重开已开启的区间时，同样拒绝。
* `REASONING_MESSAGE_START` 指向已开启的推理消息时也要拒绝。复用 `messageId` 前必须先用 `REASONING_MESSAGE_END` 关闭。区间与内部消息可以共用标识符，因此两类分别维护开启集合。
* 运行结束时仍有区间或推理消息未关闭，运行失败。

区间和推理消息的命名空间相互独立。`REASONING_START` 只开启区间，不开启消息，因此仅以区间的 `messageId` 指代消息的片段仍无所依附。

### `REASONING_ENCRYPTED_VALUE`

承载提供方的不透明加密推理产物。`subtype` 说明 `entityId` 指向消息还是工具调用，决定值的存储位置。

* 消费方必须把 `encryptedValue` 视为不透明值，不得解析、解读或假定其格式。
* 消费方必须将此值与所指消息或工具调用一同存储，在后续运行输入中原样回传，以便生产方恢复推理上下文。前提是目标能容纳它。模式未给活动消息定义加密值，因此指向活动消息时按下述未知 `entityId` 处理。
* 若降级或存储限制导致无法保留，属于内容丢失，消费方必须警告，详见[版本管理](https://docs.ag-ui.com/spec/draft/basic/versioning.md)。
* 加密产物随消息存储。[`MESSAGES_SNAPSHOT`](https://docs.ag-ui.com/spec/draft/events/state) 重述消息时会整体替换，包括 `encryptedValue`。若仍需该产物，生产方必须在快照中重新提供，省略即表示撤回。消费方只需返回所有事件应用后的现存值，不恢复被快照移除的内容。

#### `encryptedValueType`

[1.1 新增 · #2888](https://github.com/ag-ui-protocol/ag-ui/pull/2888)

同一提供方可以签发多种产物，单看字节无法分辨。例如 Anthropic 既返回可见思考的签名，也返回隐去内容的思考块，两者必须按各自类型回传。1.1 新增 `encryptedValueType` 表示类型，与 `encryptedValue` 并列出现在本事件、携带该值的每种消息及工具调用上。

* 取值由生产方定义，协议不预设。生产方应以赋予其含义的提供方或框架名为前缀，例如 `anthropic.redacted_thinking`、`openai.encrypted_content`，避免不同生产方的值冲突。
* 消费方必须像处理 `encryptedValue` 一样，将 `encryptedValueType` 视为不透明值，随值存储并原样回传。
* 类型只描述一个值，必须与其一起替换。消费方存入新 `encryptedValue` 时必须同时保存事件的 `encryptedValueType`。若事件未携带类型，必须移除旧类型，否则会给新字节贴上错误标签。
* 生产方不得在没有 `encryptedValue` 时单独发送 `encryptedValueType`。
* 无类型的值合法。新字段出现前所有生产方都如此发送，1.0 消费方剔除类型后也会如此回传。生产方必须接受后续运行输入中的这类值。
* 遇到不认识的类型时，生产方可以丢弃该值，避免将非当前提供方签发的字节发送给它。

该事件独立存在，不开启或关闭任何条目。在运行期间可随时出现，通常在相关推理区间内到达。

## 消息流

```mermaid theme={null}
sequenceDiagram
    participant Agent
    participant Client

    Agent->>Client: REASONING_START (span-1)
    Agent->>Client: REASONING_MESSAGE_START (msg-9, reasoning)
    Agent->>Client: REASONING_MESSAGE_CONTENT (delta) ×N
    Agent->>Client: REASONING_MESSAGE_END (msg-9)
    Agent->>Client: REASONING_ENCRYPTED_VALUE (message, msg-9)
    Agent->>Client: REASONING_END (span-1)
    Note over Client: stores msg-9 with its encrypted value,<br/>returns both in the next run's input
```

## 数据类型

事件结构见[模式参考](https://docs.ag-ui.com/spec/draft/schema.md)中的 [`ReasoningStartEvent`](https://docs.ag-ui.com/spec/draft/schema#reasoningstartevent)、[`ReasoningEndEvent`](https://docs.ag-ui.com/spec/draft/schema#reasoningendevent)、[`ReasoningMessageStartEvent`](https://docs.ag-ui.com/spec/draft/schema#reasoningmessagestartevent)、[`ReasoningMessageContentEvent`](https://docs.ag-ui.com/spec/draft/schema#reasoningmessagecontentevent)、[`ReasoningMessageEndEvent`](https://docs.ag-ui.com/spec/draft/schema#reasoningmessageendevent)、[`ReasoningMessageChunkEvent`](https://docs.ag-ui.com/spec/draft/schema#reasoningmessagechunkevent) 和 [`ReasoningEncryptedValueEvent`](https://docs.ag-ui.com/spec/draft/schema#reasoningencryptedvalueevent)。在会话历史中，推理消息为 [`ReasoningMessage`](https://docs.ag-ui.com/spec/draft/schema#reasoningmessage)。

## 错误处理

若 `REASONING_ENCRYPTED_VALUE` 的 `entityId` 不对应任何已知对象，则无法存储到目标位置。消费方应警告，可丢弃该事件，不得因此让运行失败。

推理事件缺少必填字段或 `subtype` 不是字符串，属于已知值格式错误，必须终止。若 `subtype` 是模式未列出的字符串，则视为消费方发布后新增的未知成员。[处理模型](https://docs.ag-ui.com/spec/draft/basic/processing.md)要求警告并剔除，因其位于必填位置，要移除整个事件。

## 安全注意事项

推理往往包含生产方有意未写入答案的信息。消费方应按会话同等保密级别处理，且只能把 `encryptedValue` 交还给签发它的生产方。它用于恢复上下文，不能当作应用数据使用。


本文档由开发者文档平台 [Mintlify](https://mintlify.com) 构建并托管。