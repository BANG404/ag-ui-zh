# 工具调用

> 智能体如何提出调用、流式传递参数并接收结果 — 草案

> [!WARNING]
>
> **草案。** 这是 AG-UI 下一版本（1.1）的工作草案，内容仍可能变化，目前尚无 SDK 实现。当前正式版为 [1.0](https://docs.ag-ui.com/spec/1.0.md)，草案的变化见[主要变更](https://docs.ag-ui.com/spec/draft/changelog.md)。

工具调用表示智能体请求执行某项操作。若工具由应用在[运行输入](https://docs.ag-ui.com/spec/draft/basic/run-input.md)中声明，则由应用执行。这是协议中人工参与的核心机制，智能体提出调用，应用决定如何处理。

## 用户交互模型

应用通常在接收流时展示工具调用，例如用卡片列出工具名称并逐步填入参数。对有副作用的工具，通常会先征求用户同意。协议不强制指定交互模式，但请参见下文[安全注意事项](#security-considerations)。

## 事件

工具调用遵循[流式模式](https://docs.ag-ui.com/spec/draft/basic/patterns/streaming.md)，通过 `toolCallId` 匹配。

### `TOOL_CALL_START`

开启调用。

```json theme={null}
{
  "type": "TOOL_CALL_START",
  "toolCallId": "call-1",
  "toolCallName": "search",
  "parentMessageId": "msg-1"
}
```

* `toolCallName` 指明所调用的工具。
* `parentMessageId` 可选，将调用关联到承载它的助手消息。若父消息属于某个子智能体，调用也必须属于它，见[子智能体](https://docs.ag-ui.com/spec/draft/events/subagents.md)。

### `TOOL_CALL_ARGS`

向已开启的调用追加参数。`delta` 携带下一段参数文本，拼接后通常是 JSON 文档。协议有意按文本传递且不校验，因为提供方可能生成错误参数字符串，此时应由应用决定如何处理，避免传输层直接终止运行。

消费方不得在 `TOOL_CALL_END` 前根据参数执行操作。调用关闭前，文本只是尚未发完的前缀。

### `TOOL_CALL_END`

关闭调用，表示参数文本已传完，不保证有效。由执行工具的一方解析。无法解析时由应用决定如何处理，不构成协议违规。

与关闭的消息一样，已关闭调用可以用相同 `toolCallId` 的新 `TOOL_CALL_START` 重新开启并追加参数。重开时 `toolCallName`、`parentMessageId` 和所有者必须相同。消费方无须检测分歧。与[重新开启的文本消息](https://docs.ag-ui.com/spec/draft/events/text-messages.md#text_message_end)不同，若消费方没发现违规，协议不保证最终保留哪个值。

### `TOOL_CALL_CHUNK`

这是紧凑写法。消费方必须依[流式模式](https://docs.ag-ui.com/spec/draft/basic/patterns/streaming.md#the-chunked-form)展开分块。首块必须携带 `toolCallId` 和 `toolCallName`。后续块若重复 `toolCallName` 或 `parentMessageId` 且值冲突，运行必须失败。

### `TOOL_CALL_RESULT`

携带调用结果。它是拥有独立 `messageId` 的工具消息，不会重开所回答的调用。

```json theme={null}
{
  "type": "TOOL_CALL_RESULT",
  "messageId": "msg-2",
  "toolCallId": "call-1",
  "content": "3 results found."
}
```

智能体执行的工具可在调用所在运行返回结果。客户端执行的工具结果则可能完全不出现在流中，而是在下一次运行输入中以工具消息返回生产方。

#### 结果内容

`content` 必须为字符串或有序的 [`ContentPart`](https://docs.ag-ui.com/spec/draft/schema#contentpart) 列表，支持与[用户消息](https://docs.ag-ui.com/spec/draft/basic/run-input.md#messages)相同的 `text`、`image`、`audio`、`video` 和 `document`。每个媒体部分的 `source` 可以是内联数据、URL 或[提供方文件句柄](https://docs.ag-ui.com/spec/draft/basic/run-input.md#provider-file-handles)。事件生成的工具消息结构相同，因此结果可原样进入下次运行的 `messages`。

```json theme={null}
{
  "type": "TOOL_CALL_RESULT",
  "messageId": "msg-2",
  "toolCallId": "call-1",
  "content": [
    { "type": "text", "text": "Invoice INV-2291 attached." },
    {
      "type": "document",
      "source": { "type": "url", "value": "https://example.com/INV-2291.pdf", "mimeType": "application/pdf" },
      "metadata": { "title": "INV-2291" }
    }
  ]
}
```

* 返回 JSON 对象等结构化数据的工具将其序列化为字符串或 `text` 部分。协议没有 JSON 部分。各提供方都接受文本工具结果，即便使用带类型的对象，到达提供方边界时也需要转为文本。
* 内容部分未建模的信息，例如搜索结果的来源和标题、文档文件名，都放入该部分的 `metadata`。协议未定义提供方专属的结果块，如支持引用的搜索结果或浏览器状态。生产方可将其映射到现有部分，或透传。
* 工具若已将输出上传给模型提供方，例如将生成的报告保存在其文件库，应通过 `file` 来源返回句柄，避免重发字节。适用与输入[相同的规则](https://docs.ag-ui.com/spec/draft/basic/run-input.md#provider-file-handles)，消费方渲染结果时将句柄视为不透明值。
* 模型无法接收某个部分时，例如纯文本模型收到图片、不支持音频工具结果的提供方收到音频，或收到其他提供方签发的句柄，生产方不得因此让运行失败。按[运行输入规则](https://docs.ag-ui.com/spec/draft/basic/run-input.md#messages)中用户内容的做法，丢弃该部分并继续，但必须回答调用。若所有部分都被丢弃，则以空字符串回答，因为多数模型会直接拒绝带有未答调用的历史。
* 只能保存字符串的渲染器、存储或旧桥接器等消费方按顺序拼接列表中的 `text` 部分，忽略其他部分。这属于有损降级，应予告知，见[版本管理](https://docs.ag-ui.com/spec/draft/basic/versioning.md)。
* 早于内容部分机制的对端不会发送 `protocolVersion`。生产方若知道对端较旧，可在发送前同样展平结果，但丢失任何部分时必须警告。不得为丢失部分填入占位符，降级只调整结构，不添加原本不存在的含义。

#### `error`

[1.1 新增 · #3232](https://github.com/ag-ui-protocol/ag-ui/pull/3232)

工具消息可通过 [`ToolMessage.error`](https://docs.ag-ui.com/spec/draft/schema#toolmessage) 报告工具失败。此前生成消息的事件无法报告失败，消费方只能等 `MESSAGES_SNAPSHOT` 重述消息后才显示调用失败，通常已经晚于运行结束。现在 `TOOL_CALL_RESULT` 的 `error` 可直接携带该值。

```json theme={null}
{
  "type": "TOOL_CALL_RESULT",
  "messageId": "msg-2",
  "toolCallId": "call-1",
  "content": "Error: weather service timed out after 10s",
  "error": "weather service timed out after 10s"
}
```

* `error` 中出现字符串表示工具调用失败，不影响运行结果。生产方不得发送空 `error`，因为接收该值的 `ToolMessage.error` 未定义空值语义，而且某些序列化器会丢弃空字符串。工具未给出原因时，生产方应以文字说明。
* 即使收到空 `error`，消费方也要按调用失败且原因不明处理，并应警告。模式有意接受空字符串，以免生产方的缺陷导致运行失败。复制到工具消息后，空 `error` 的含义仍未定义，这也是禁止发送并建议警告的原因。
* 缺少 `error` 仅表示生产方未在该事件上报告失败。1.1 之前的生产方没有此字段，后续 `MESSAGES_SNAPSHOT` 也可能将调用标记为失败。消费方不得把缺省当作成功的证据。
* `error` 与 `content` 一起传递，不能替代它，以便失败时保留部分结果。模型仍通过 `content` 了解调用情况，生产方应在其中描述失败。这样即使对端丢弃 `error` 标记，也能保留解释，见[版本管理](https://docs.ag-ui.com/spec/draft/basic/versioning.md)。
* 从流构建消息的消费方必须将 `error` 原样复制到事件生成的工具消息上，包括空字符串。
* 生产方在 `MESSAGES_SNAPSHOT` 等位置重述工具消息时，必须保留事件发送的 `error`，除非正在修正结果。修正时重述新内容及当前适用的 `error`，也可不再携带错误。与所有 [`MESSAGES_SNAPSHOT`](https://docs.ag-ui.com/spec/draft/events/state#messages_snapshot) 一样，快照替换消费方的消息副本，修正中移除的旧 `error` 不再保留。
* 遵循处理模型的 1.0 消费方会剔除 `error` 并继续运行。JSON 传输建议同时警告，protobuf 解码器静默跳过其构建后新增的字段，见 [HTTP protobuf](https://docs.ag-ui.com/spec/draft/basic/transports/http-protobuf.md)。宽松解析器可保留或静默丢弃该字段，因此生产方不能依赖警告。已知对端较旧时，生产方可省略事件的 `error`，但这是有损降级，按[版本规则](https://docs.ag-ui.com/spec/draft/basic/versioning.md)必须警告。此时生产方应在重述的工具消息中设置 `error`，让旧对端仍能看到失败。

## 前端工具

[运行输入](https://docs.ag-ui.com/spec/draft/basic/run-input.md#tools)的 `tools` 列表由应用提供。智能体提出调用，应用负责执行。消费方无法在运行中途发送消息，因此回答只能跨越运行边界。往返流程如下。

* 调用前端工具的生产方不得自行回答。不得发送 `TOOL_CALL_RESULT`，也不得捏造工具消息。结果由应用产生。
* 生产方在调用未获回答时结束运行，必须使用成功结果或省略结果，不得报告中断。无需依赖结果的工作一旦完成，就应及时结束。一次运行可留下多个未答前端调用，由应用一起回答。
* 成功结果中的 `pendingToolCallIds` 按调用顺序列出未答调用。存在待处理调用时生产方应发送该列表。发送时必须恰好包含本次运行开启且没有通过 `TOOL_CALL_RESULT` 回答的全部调用。仅凭 `RUN_FINISHED` 无法判断是否有待办。列表缺省或为空时，消费方如需知道，须从流中查找开启却未获结果的调用，不得将缺省视为没有待办。中断结果不带此列表，同样从流中推导。
* 运行结束后，应用按自身规则取得必要同意，执行或拒绝每个未答前端调用。若要继续线程，必须先全部回答。下次运行的 `messages` 按 `toolCallId` 为每次调用提供一条工具消息。失败也算回答，设置 `error` 即可。用户拒绝时应明确说明。与 [`TOOL_CALL_RESULT`](#result-content) 一样，工具消息的 `content` 可为字符串或内容部分列表。例如截图或选取文件时，直接用媒体部分回答。未答调用会中断智能体思路，许多模型也会拒绝这样的历史。放弃线程时无须回答，和恢复覆盖规则一样，此规则仅约束继续线程的情况。

这与[中断](https://docs.ag-ui.com/spec/draft/basic/patterns/interrupt-resume.md)的往返机制不同。中断由生产方明确停止并提问，通过恢复条目回答。前端工具调用沿用普通消息循环，由会话历史回答。

> [!NOTE]
>
> 因前端工具调用而停止的运行算作已完成，不算中断，也无需第三种结束类型。结果报告生产方已知的原因，但它不知道是否还需等待。渲染图表、跳转、高亮等前端工具本身常是最后一步。是否以结果发起新运行由应用按工具规则决定。因此生产方在成功结果中说明已知情况，即运行已完成，另有这些调用未获回答。旧消费方即便剔除了该字段，仍会读到成功结果，照常推导待处理调用。

生产方应只调用已声明的前端工具。调用输入未声明的工具本身不构成协议违规，由消费方决定如何处理。生产方在智能体侧执行的自有工具无需声明，在流中用 `TOOL_CALL_RESULT` 回答。

## 消息流

客户端执行的工具横跨两次运行。

```mermaid theme={null}
sequenceDiagram
    participant Agent
    participant Application

    Agent->>Application: TOOL_CALL_START (call-1, "confirm_order")
    Agent->>Application: TOOL_CALL_ARGS (…)
    Agent->>Application: TOOL_CALL_END
    Agent->>Application: RUN_FINISHED
    Note over Application: executes the tool<br/>(with user consent where due)
    Application->>Agent: next RunAgentInput (messages include the tool result)
```

## 数据类型

事件结构见[模式参考](https://docs.ag-ui.com/spec/draft/schema.md)中的 [`ToolCallStartEvent`](https://docs.ag-ui.com/spec/draft/schema#toolcallstartevent)、[`ToolCallArgsEvent`](https://docs.ag-ui.com/spec/draft/schema#toolcallargsevent)、[`ToolCallEndEvent`](https://docs.ag-ui.com/spec/draft/schema#toolcallendevent)、[`ToolCallChunkEvent`](https://docs.ag-ui.com/spec/draft/schema#toolcallchunkevent) 和 [`ToolCallResultEvent`](https://docs.ag-ui.com/spec/draft/schema#toolcallresultevent)。历史中的调用以 [`ToolCall`](https://docs.ag-ui.com/spec/draft/schema#toolcall) 附于 [`AssistantMessage`](https://docs.ag-ui.com/spec/draft/schema#assistantmessage)，结果则是 [`ToolMessage`](https://docs.ag-ui.com/spec/draft/schema#toolmessage)，内容为字符串或 [`ContentPart`](https://docs.ag-ui.com/spec/draft/schema#contentpart) 列表。已声明的工具是 [`Tool`](https://docs.ag-ui.com/spec/draft/schema#tool) 对象，位于 [`RunAgentInput`](https://docs.ag-ui.com/spec/draft/schema#runagentinput) 上。

各部分按内容命名，如 `TextPart`、`ImagePart`，因为同一部分既能随用户消息进入模型，也能随工具结果从流中输出。为后续次版本支持助手消息携带内容部分，预留 `ReasoningPart`、`ToolCallPart`、`AssistantPart`。当前尚未定义，生产方不得发送。

## 错误处理

[流式模式](https://docs.ag-ui.com/spec/draft/basic/patterns/streaming.md)的顺序规则完整适用。延续或关闭未开启的调用，或重开已开启的调用，都会导致失败。运行结束时仍有调用未关闭也属违规。

## 安全注意事项

工具调用把模型输出变成实际操作，是协议中最大的攻击面。

* 模型生成的参数必须视为不可信输入。若工具已声明参数模式，按模式校验，否则按不可信载荷严格检查。绝不能将未经转义的参数直接插入 shell 命令、查询或标记。
* 应用在执行有副作用的工具调用前应取得用户同意，未经批准时不得声称用户已批准。
* 工具结果中的数据来自工具访问的各种来源。消费方不得把其中的文本当作协议内容或拥有用户授权的指令。
* 若调用的是未声明工具，应先按新工具的标准审查，再考虑执行。


本文档由开发者文档平台 [Mintlify](https://mintlify.com) 构建并托管。