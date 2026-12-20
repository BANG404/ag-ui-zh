# 文本消息

> 从智能体向用户流式发送会话文本 — 草案

> [!WARNING]
>
> **草案。** 这是 AG-UI 下一版本（1.1）的工作草案，内容仍可能变化，目前尚无 SDK 实现。当前正式版为 [1.0](https://docs.ag-ui.com/spec/1.0.md)，草案的变化见[主要变更](https://docs.ag-ui.com/spec/draft/changelog.md)。

文本消息是用户实际阅读的会话文字。生产方边生成边发送，界面可即时渲染，无需等整条消息完成。

## 用户交互模型

通常以聊天记录形式展示文本消息，内容逐步出现。协议不限定展示方式，消费方既可缓冲整条消息再显示，也可逐个词元渲染。

## 事件

文本消息遵循[流式模式](https://docs.ag-ui.com/spec/draft/basic/patterns/streaming.md)，通过 `messageId` 匹配。内容之前必须开启，运行结束之前必须关闭，不得重复开启已开启的 ID。

### `TEXT_MESSAGE_START`

开启消息。

```json theme={null}
{
  "type": "TEXT_MESSAGE_START",
  "messageId": "msg-1",
  "role": "assistant"
}
```

* `role` 可选，缺省表示 `assistant`。取值范围见[模式](https://docs.ag-ui.com/spec/draft/schema.md#textmessagerole)。
* `name` 可选，用于区分同一角色下的多位发言者。

### `TEXT_MESSAGE_CONTENT`

向已开启的消息追加内容。`delta` 携带下一段文本，各增量按到达顺序拼接。

```json theme={null}
{
  "type": "TEXT_MESSAGE_CONTENT",
  "messageId": "msg-1",
  "delta": "Hello, world."
}
```

### `TEXT_MESSAGE_END`

关闭消息。关闭后仍可用相同 `messageId` 的新 `TEXT_MESSAGE_START` 重新开启，后续内容追加到原消息。重开的 `TEXT_MESSAGE_START` 必须与原消息的所有者、`role`、`name` 一致。原有取值保持有效，消费方无须检测分歧。后续 [`MESSAGES_SNAPSHOT`](https://docs.ag-ui.com/spec/draft/events/state) 也可整体重述消息。除此之外，任何事件都不得修改已关闭消息的内容。

> [!NOTE]
>
> 同次运行内以不同所有者重开消息，属于[子智能体规则](https://docs.ag-ui.com/spec/draft/events/subagents.md)禁止的归属冲突。跨运行时消费方已重置归属跟踪，因此无须检测跨运行冲突。生产方的义务在两种情况下相同。

### `TEXT_MESSAGE_CHUNK`

这是紧凑写法。消费方必须按[流式模式](https://docs.ag-ui.com/spec/draft/basic/patterns/streaming.md#the-chunked-form)展开为上述三种事件，包括首块要求和重复字段冲突规则。

## 消息流

```mermaid theme={null}
sequenceDiagram
    participant Agent
    participant Client
    participant UI

    Agent->>Client: TEXT_MESSAGE_START (msg-1, assistant)
    Client->>UI: new message appears
    loop streaming
        Agent->>Client: TEXT_MESSAGE_CONTENT (delta)
        Client->>UI: text grows
    end
    Agent->>Client: TEXT_MESSAGE_END (msg-1)
    Client->>UI: message complete
```

## 数据类型

事件结构见[模式参考](https://docs.ag-ui.com/spec/draft/schema.md)中的 [`TextMessageStartEvent`](https://docs.ag-ui.com/spec/draft/schema#textmessagestartevent)、[`TextMessageContentEvent`](https://docs.ag-ui.com/spec/draft/schema#textmessagecontentevent)、[`TextMessageEndEvent`](https://docs.ag-ui.com/spec/draft/schema#textmessageendevent) 和 [`TextMessageChunkEvent`](https://docs.ag-ui.com/spec/draft/schema#textmessagechunkevent)。组装后的消息根据角色在历史中表现为 [`AssistantMessage`](https://docs.ag-ui.com/spec/draft/schema#assistantmessage)、[`UserMessage`](https://docs.ag-ui.com/spec/draft/schema#usermessage)、[`SystemMessage`](https://docs.ag-ui.com/spec/draft/schema#systemmessage) 或 [`DeveloperMessage`](https://docs.ag-ui.com/spec/draft/schema#developermessage)。

消息所有事件的元数据按[元数据规则](https://docs.ag-ui.com/spec/draft/basic/metadata.md)逐键合并到该消息，同键以后写为准。

## 错误处理

未开启的 `messageId` 收到 `TEXT_MESSAGE_CONTENT` 或 `TEXT_MESSAGE_END`，或已开启的 ID 又收到 `TEXT_MESSAGE_START`，均属于序列错误，运行必须失败。运行结束时消息仍未关闭也属违规。文本消息严格遵守[流式模式](https://docs.ag-ui.com/spec/draft/basic/patterns/streaming.md)。


本文档由开发者文档平台 [Mintlify](https://mintlify.com) 构建并托管。