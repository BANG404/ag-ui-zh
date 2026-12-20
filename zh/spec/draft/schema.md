# 模式参考

> 草案模式的所有定义，每项定义有独立锚点。本页自动生成，请勿编辑。

> [!WARNING]
>
> **草案。** 这是 AG-UI 下一版本（1.1）的工作草案，
> 内容仍可能变化，目前尚无 SDK 实现。当前正式版为
> [1.0](https://docs.ag-ui.com/spec/1.0.md)，详见[主要变更](https://docs.ag-ui.com/spec/draft/changelog.md)
> 中的草案变化。

本页根据机器可读的模式
[`/spec/draft/schema.json`](https://docs.ag-ui.com/spec/draft/schema.json) 自动生成。结构以该模式为准，
规范正文可直接链接到定义，无须重新描述。
请修改模式后重新生成，不要手动编辑。

每项定义的锚点为其名称的小写形式。

## 事件

包括事件联合、判别字段和所有事件。字段来自的混入类型见[混入类型](#mixins)。

### `EventType`

每个事件都携带的判别字段。

**允许值**

`TEXT_MESSAGE_START` · `TEXT_MESSAGE_CONTENT` · `TEXT_MESSAGE_END` · `TEXT_MESSAGE_CHUNK` · `TOOL_CALL_START` · `TOOL_CALL_ARGS` · `TOOL_CALL_END` · `TOOL_CALL_CHUNK` · `TOOL_CALL_RESULT` · `STATE_SNAPSHOT` · `STATE_DELTA` · `MESSAGES_SNAPSHOT` · `ACTIVITY_SNAPSHOT` · `ACTIVITY_DELTA` · `RAW` · `CUSTOM` · `RUN_STARTED` · `RUN_FINISHED` · `RUN_ERROR` · `STEP_STARTED` · `STEP_FINISHED` · `REASONING_START` · `REASONING_MESSAGE_START` · `REASONING_MESSAGE_CONTENT` · `REASONING_MESSAGE_END` · `REASONING_MESSAGE_CHUNK` · `REASONING_END` · `REASONING_ENCRYPTED_VALUE` · `SUBAGENT_STARTED` · `SUBAGENT_FINISHED` · `SUBAGENT_ERROR`

### `TextMessageStartEvent`

开启流式文本消息。内容通过 `TEXT_MESSAGE_CONTENT` 到达，以 `TEXT_MESSAGE_END` 结束。

**字段**

* `type` — `"TEXT_MESSAGE_START"` ([`EventType`](#eventtype))，**必填**。事件类型。每个事件定义都将它限定为唯一值。
* `timestamp` — `integer`（最小值 -9007199254740991，最大值 9007199254740991），可选。事件创建时间。限制在 JSON 数字可无损往返的范围内，只使用整数，确保双方读取的值一致。规范历来未规定单位，因此这里不作限制。实际设置此值的 SDK 均使用自 Unix 纪元起的毫秒数，其他单位即使通过校验也会导致消费方误读。协议不用该值参与计算。
* `rawEvent` — 任意 JSON 值，排除 `null`，可选。转换前的提供方原生事件。原样保留，供调试及需要协议未建模细节的消费方使用。可为任意 JSON 值。
* `metadata` — [`Metadata`](#metadata)，可选。附加到本事件的额外信息。
* `subagentRunId` — [`SubagentRunId`](#subagentrunid)，可选。所属子智能体调用。缺省表示父智能体直接产生。
* `messageId` — `string`，**必填**。标识流正在构建的消息，关联后续内容和结束事件。
* `role` — [`TextMessageRole`](#textmessagerole)，可选。消息发送者。角色缺省表示助手。校验器只把默认值当作说明，因此这一行为由规范正文明确规定。默认为 `"assistant"`。
* `name` — `string`，可选。发送者可选显示名，供同一角色下有多名参与者的提供方使用。

封闭对象。模式拒绝未列出的成员。

组合自 [`BaseEvent`](#baseevent), [`Attributable`](#attributable)，组合后的字段见上文。

### `TextMessageContentEvent`

向流式文本消息追加片段。

**字段**

* `type` — `"TEXT_MESSAGE_CONTENT"` ([`EventType`](#eventtype))，**必填**。事件类型。每个事件定义都将它限定为唯一值。
* `timestamp` — `integer`（最小值 -9007199254740991，最大值 9007199254740991），可选。事件创建时间。限制在 JSON 数字可无损往返的范围内，只使用整数，确保双方读取的值一致。规范历来未规定单位，因此这里不作限制。实际设置此值的 SDK 均使用自 Unix 纪元起的毫秒数，其他单位即使通过校验也会导致消费方误读。协议不用该值参与计算。
* `rawEvent` — 任意 JSON 值，排除 `null`，可选。转换前的提供方原生事件。原样保留，供调试及需要协议未建模细节的消费方使用。可为任意 JSON 值。
* `metadata` — [`Metadata`](#metadata)，可选。附加到本事件的额外信息。
* `subagentRunId` — [`SubagentRunId`](#subagentrunid)，可选。所属子智能体调用。缺省表示父智能体直接产生。
* `messageId` — `string`，**必填**。片段所属消息。
* `delta` — `string`，**必填**。要追加的片段。允许空字符串。提供方可能发送空增量保持连接或等待工具调用决策，拒绝会终止正常运行。

封闭对象。模式拒绝未列出的成员。

组合自 [`BaseEvent`](#baseevent), [`Attributable`](#attributable)，组合后的字段见上文。

### `TextMessageEndEvent`

关闭流式文本消息。

**字段**

* `type` — `"TEXT_MESSAGE_END"` ([`EventType`](#eventtype))，**必填**。事件类型。每个事件定义都将它限定为唯一值。
* `timestamp` — `integer`（最小值 -9007199254740991，最大值 9007199254740991），可选。事件创建时间。限制在 JSON 数字可无损往返的范围内，只使用整数，确保双方读取的值一致。规范历来未规定单位，因此这里不作限制。实际设置此值的 SDK 均使用自 Unix 纪元起的毫秒数，其他单位即使通过校验也会导致消费方误读。协议不用该值参与计算。
* `rawEvent` — 任意 JSON 值，排除 `null`，可选。转换前的提供方原生事件。原样保留，供调试及需要协议未建模细节的消费方使用。可为任意 JSON 值。
* `metadata` — [`Metadata`](#metadata)，可选。附加到本事件的额外信息。
* `subagentRunId` — [`SubagentRunId`](#subagentrunid)，可选。所属子智能体调用。缺省表示父智能体直接产生。
* `messageId` — `string`，**必填**。要关闭的消息。

封闭对象。模式拒绝未列出的成员。

组合自 [`BaseEvent`](#baseevent), [`Attributable`](#attributable)，组合后的字段见上文。

### `TextMessageChunkEvent`

开始、内容和结束序列的简写，供无法预判消息起点的生产方使用。后续块可省略未变化的字段，因此所有字段都可选。无字段分块延续哪条消息，按规范正文的序列规则确定。

**字段**

* `type` — `"TEXT_MESSAGE_CHUNK"` ([`EventType`](#eventtype))，**必填**。事件类型。每个事件定义都将它限定为唯一值。
* `timestamp` — `integer`（最小值 -9007199254740991，最大值 9007199254740991），可选。事件创建时间。限制在 JSON 数字可无损往返的范围内，只使用整数，确保双方读取的值一致。规范历来未规定单位，因此这里不作限制。实际设置此值的 SDK 均使用自 Unix 纪元起的毫秒数，其他单位即使通过校验也会导致消费方误读。协议不用该值参与计算。
* `rawEvent` — 任意 JSON 值，排除 `null`，可选。转换前的提供方原生事件。原样保留，供调试及需要协议未建模细节的消费方使用。可为任意 JSON 值。
* `metadata` — [`Metadata`](#metadata)，可选。附加到本事件的额外信息。
* `subagentRunId` — [`SubagentRunId`](#subagentrunid)，可选。所属子智能体调用。缺省表示父智能体直接产生。
* `messageId` — `string`，可选。分块所属消息。缺省则延续已开启的消息。
* `role` — [`TextMessageRole`](#textmessagerole)，可选。开启消息的分块上标明的发送者。
* `delta` — `string`，可选。要追加的片段，可以为空字符串。
* `name` — `string`，可选。发送者可选显示名。

封闭对象。模式拒绝未列出的成员。

组合自 [`BaseEvent`](#baseevent), [`Attributable`](#attributable)，组合后的字段见上文。

### `ToolCallStartEvent`

开启工具调用。参数通过 `TOOL_CALL_ARGS` 到达，以 `TOOL_CALL_END` 结束。

**字段**

* `type` — `"TOOL_CALL_START"` ([`EventType`](#eventtype))，**必填**。事件类型。每个事件定义都将它限定为唯一值。
* `timestamp` — `integer`（最小值 -9007199254740991，最大值 9007199254740991），可选。事件创建时间。限制在 JSON 数字可无损往返的范围内，只使用整数，确保双方读取的值一致。规范历来未规定单位，因此这里不作限制。实际设置此值的 SDK 均使用自 Unix 纪元起的毫秒数，其他单位即使通过校验也会导致消费方误读。协议不用该值参与计算。
* `rawEvent` — 任意 JSON 值，排除 `null`，可选。转换前的提供方原生事件。原样保留，供调试及需要协议未建模细节的消费方使用。可为任意 JSON 值。
* `metadata` — [`Metadata`](#metadata)，可选。附加到本事件的额外信息。
* `subagentRunId` — [`SubagentRunId`](#subagentrunid)，可选。所属子智能体调用。缺省表示父智能体直接产生。
* `toolCallId` — `string`，**必填**。标识调用，关联后续参数、结束和结果事件。
* `toolCallName` — `string`，**必填**。被调用的工具。
* `parentMessageId` — `string`，可选。承载此调用的助手消息。缺省表示生产方未关联任何消息。

封闭对象。模式拒绝未列出的成员。

组合自 [`BaseEvent`](#baseevent), [`Attributable`](#attributable)，组合后的字段见上文。

### `ToolCallArgsEvent`

追加工具调用参数片段。

**字段**

* `type` — `"TOOL_CALL_ARGS"` ([`EventType`](#eventtype))，**必填**。事件类型。每个事件定义都将它限定为唯一值。
* `timestamp` — `integer`（最小值 -9007199254740991，最大值 9007199254740991），可选。事件创建时间。限制在 JSON 数字可无损往返的范围内，只使用整数，确保双方读取的值一致。规范历来未规定单位，因此这里不作限制。实际设置此值的 SDK 均使用自 Unix 纪元起的毫秒数，其他单位即使通过校验也会导致消费方误读。协议不用该值参与计算。
* `rawEvent` — 任意 JSON 值，排除 `null`，可选。转换前的提供方原生事件。原样保留，供调试及需要协议未建模细节的消费方使用。可为任意 JSON 值。
* `metadata` — [`Metadata`](#metadata)，可选。附加到本事件的额外信息。
* `subagentRunId` — [`SubagentRunId`](#subagentrunid)，可选。所属子智能体调用。缺省表示父智能体直接产生。
* `toolCallId` — `string`，**必填**。参数所属调用。
* `delta` — `string`，**必填**。参数片段，拼接后形成调用参数文本。通常是 JSON 文档，但协议不校验，见 `FunctionCall.arguments`。单个片段不是完整文档，因此采用字符串，可为空。

封闭对象。模式拒绝未列出的成员。

组合自 [`BaseEvent`](#baseevent), [`Attributable`](#attributable)，组合后的字段见上文。

### `ToolCallEndEvent`

关闭工具调用，表示参数已传完。

**字段**

* `type` — `"TOOL_CALL_END"` ([`EventType`](#eventtype))，**必填**。事件类型。每个事件定义都将它限定为唯一值。
* `timestamp` — `integer`（最小值 -9007199254740991，最大值 9007199254740991），可选。事件创建时间。限制在 JSON 数字可无损往返的范围内，只使用整数，确保双方读取的值一致。规范历来未规定单位，因此这里不作限制。实际设置此值的 SDK 均使用自 Unix 纪元起的毫秒数，其他单位即使通过校验也会导致消费方误读。协议不用该值参与计算。
* `rawEvent` — 任意 JSON 值，排除 `null`，可选。转换前的提供方原生事件。原样保留，供调试及需要协议未建模细节的消费方使用。可为任意 JSON 值。
* `metadata` — [`Metadata`](#metadata)，可选。附加到本事件的额外信息。
* `subagentRunId` — [`SubagentRunId`](#subagentrunid)，可选。所属子智能体调用。缺省表示父智能体直接产生。
* `toolCallId` — `string`，**必填**。要关闭的调用。

封闭对象。模式拒绝未列出的成员。

组合自 [`BaseEvent`](#baseevent), [`Attributable`](#attributable)，组合后的字段见上文。

### `ToolCallChunkEvent`

工具调用开始、参数和结束序列的简写。与 `TEXT_MESSAGE_CHUNK` 同理，所有字段都可选。

**字段**

* `type` — `"TOOL_CALL_CHUNK"` ([`EventType`](#eventtype))，**必填**。事件类型。每个事件定义都将它限定为唯一值。
* `timestamp` — `integer`（最小值 -9007199254740991，最大值 9007199254740991），可选。事件创建时间。限制在 JSON 数字可无损往返的范围内，只使用整数，确保双方读取的值一致。规范历来未规定单位，因此这里不作限制。实际设置此值的 SDK 均使用自 Unix 纪元起的毫秒数，其他单位即使通过校验也会导致消费方误读。协议不用该值参与计算。
* `rawEvent` — 任意 JSON 值，排除 `null`，可选。转换前的提供方原生事件。原样保留，供调试及需要协议未建模细节的消费方使用。可为任意 JSON 值。
* `metadata` — [`Metadata`](#metadata)，可选。附加到本事件的额外信息。
* `subagentRunId` — [`SubagentRunId`](#subagentrunid)，可选。所属子智能体调用。缺省表示父智能体直接产生。
* `toolCallId` — `string`，可选。分块所属调用。缺省则延续已开启的调用。
* `toolCallName` — `string`，可选。开启调用的分块上标明的工具。
* `parentMessageId` — `string`，可选。承载该调用的助手消息。
* `delta` — `string`，可选。参数片段，可以为空字符串。

封闭对象。模式拒绝未列出的成员。

组合自 [`BaseEvent`](#baseevent), [`Attributable`](#attributable)，组合后的字段见上文。

### `ToolCallResultEvent`

承载工具返回值。它创建新的工具消息，不追加到已有消息，因此拥有自己的 `messageId`。

**字段**

* `type` — `"TOOL_CALL_RESULT"` ([`EventType`](#eventtype))，**必填**。事件类型。每个事件定义都将它限定为唯一值。
* `timestamp` — `integer`（最小值 -9007199254740991，最大值 9007199254740991），可选。事件创建时间。限制在 JSON 数字可无损往返的范围内，只使用整数，确保双方读取的值一致。规范历来未规定单位，因此这里不作限制。实际设置此值的 SDK 均使用自 Unix 纪元起的毫秒数，其他单位即使通过校验也会导致消费方误读。协议不用该值参与计算。
* `rawEvent` — 任意 JSON 值，排除 `null`，可选。转换前的提供方原生事件。原样保留，供调试及需要协议未建模细节的消费方使用。可为任意 JSON 值。
* `metadata` — [`Metadata`](#metadata)，可选。附加到本事件的额外信息。
* `subagentRunId` — [`SubagentRunId`](#subagentrunid)，可选。所属子智能体调用。缺省表示父智能体直接产生。
* `messageId` — `string`，**必填**。由该结果生成的工具消息。
* `toolCallId` — `string`，**必填**。该结果回答的调用。
* `content` — `string` | 数组，元素为 [`ContentPart`](#contentpart)，**必填**。工具返回的纯文本或有序内容部分列表，结构与事件生成的工具消息相同。结构化数据序列化为文本，媒体则单独作为内容部分传递。
* `role` — `"tool"`，可选。仅用于与生成的消息保持对称。值固定，生产方可省略。
* `error` — `string`，可选。工具失败时的原因。字符串表示工具调用失败，不影响运行结果。生产方不得发送空字符串，消费方即使收到空字符串仍按失败处理，因此模式允许该值。生成的工具消息在 `error` 中保留相同值。缺省仅表示生产方未在此事件上报告失败，不保证调用成功。与内容并存，以便失败时保留部分结果。

封闭对象。模式拒绝未列出的成员。

组合自 [`BaseEvent`](#baseevent), [`Attributable`](#attributable)，组合后的字段见上文。

### `StateSnapshotEvent`

整体替换智能体状态。在增量无法表达变化或需要重新同步消费方时发送。

**字段**

* `type` — `"STATE_SNAPSHOT"` ([`EventType`](#eventtype))，**必填**。事件类型。每个事件定义都将它限定为唯一值。
* `timestamp` — `integer`（最小值 -9007199254740991，最大值 9007199254740991），可选。事件创建时间。限制在 JSON 数字可无损往返的范围内，只使用整数，确保双方读取的值一致。规范历来未规定单位，因此这里不作限制。实际设置此值的 SDK 均使用自 Unix 纪元起的毫秒数，其他单位即使通过校验也会导致消费方误读。协议不用该值参与计算。
* `rawEvent` — 任意 JSON 值，排除 `null`，可选。转换前的提供方原生事件。原样保留，供调试及需要协议未建模细节的消费方使用。可为任意 JSON 值。
* `metadata` — [`Metadata`](#metadata)，可选。附加到本事件的额外信息。
* `subagentRunId` — [`SubagentRunId`](#subagentrunid)，可选。所属子智能体调用。缺省表示父智能体直接产生。
* `snapshot` — [`State`](#state)，**必填**。完整的新状态。

封闭对象。模式拒绝未列出的成员。

组合自 [`BaseEvent`](#baseevent), [`Attributable`](#attributable)，组合后的字段见上文。

### `StateDeltaEvent`

增量修改智能体状态。

**字段**

* `type` — `"STATE_DELTA"` ([`EventType`](#eventtype))，**必填**。事件类型。每个事件定义都将它限定为唯一值。
* `timestamp` — `integer`（最小值 -9007199254740991，最大值 9007199254740991），可选。事件创建时间。限制在 JSON 数字可无损往返的范围内，只使用整数，确保双方读取的值一致。规范历来未规定单位，因此这里不作限制。实际设置此值的 SDK 均使用自 Unix 纪元起的毫秒数，其他单位即使通过校验也会导致消费方误读。协议不用该值参与计算。
* `rawEvent` — 任意 JSON 值，排除 `null`，可选。转换前的提供方原生事件。原样保留，供调试及需要协议未建模细节的消费方使用。可为任意 JSON 值。
* `metadata` — [`Metadata`](#metadata)，可选。附加到本事件的额外信息。
* `subagentRunId` — [`SubagentRunId`](#subagentrunid)，可选。所属子智能体调用。缺省表示父智能体直接产生。
* `delta` — [`JsonPatch`](#jsonpatch)，**必填**。针对当前状态的 RFC 6902 补丁。结构正确不保证能应用。格式合法的操作也可能指向不存在的路径，RFC 6902 将这种情况留给应用方处理。

封闭对象。模式拒绝未列出的成员。

组合自 [`BaseEvent`](#baseevent), [`Attributable`](#attributable)，组合后的字段见上文。

### `MessagesSnapshotEvent`

按顺序列出生产方拥有的所有消息。消费方可能保留生产方未跟踪的消息，因此需要按规范正文在会话范围内对齐，不能直接覆盖。快照不属于单个子智能体，自身不带归属信息，但通过所含消息确定每条消息归哪个子智能体所有。

**字段**

* `type` — `"MESSAGES_SNAPSHOT"` ([`EventType`](#eventtype))，**必填**。事件类型。每个事件定义都将它限定为唯一值。
* `timestamp` — `integer`（最小值 -9007199254740991，最大值 9007199254740991），可选。事件创建时间。限制在 JSON 数字可无损往返的范围内，只使用整数，确保双方读取的值一致。规范历来未规定单位，因此这里不作限制。实际设置此值的 SDK 均使用自 Unix 纪元起的毫秒数，其他单位即使通过校验也会导致消费方误读。协议不用该值参与计算。
* `rawEvent` — 任意 JSON 值，排除 `null`，可选。转换前的提供方原生事件。原样保留，供调试及需要协议未建模细节的消费方使用。可为任意 JSON 值。
* `metadata` — [`Metadata`](#metadata)，可选。附加到本事件的额外信息。
* `messages` — 数组，元素为 [`Message`](#message)，**必填**。生产方声明的有序消息列表。

封闭对象。模式拒绝未列出的成员。

组合自 [`BaseEvent`](#baseevent)，组合后的字段见上文。

### `ActivitySnapshotEvent`

报告会话内容之外的结构化进度，例如界面以独立组件呈现的步骤。

**字段**

* `type` — `"ACTIVITY_SNAPSHOT"` ([`EventType`](#eventtype))，**必填**。事件类型。每个事件定义都将它限定为唯一值。
* `timestamp` — `integer`（最小值 -9007199254740991，最大值 9007199254740991），可选。事件创建时间。限制在 JSON 数字可无损往返的范围内，只使用整数，确保双方读取的值一致。规范历来未规定单位，因此这里不作限制。实际设置此值的 SDK 均使用自 Unix 纪元起的毫秒数，其他单位即使通过校验也会导致消费方误读。协议不用该值参与计算。
* `rawEvent` — 任意 JSON 值，排除 `null`，可选。转换前的提供方原生事件。原样保留，供调试及需要协议未建模细节的消费方使用。可为任意 JSON 值。
* `metadata` — [`Metadata`](#metadata)，可选。附加到本事件的额外信息。
* `subagentRunId` — [`SubagentRunId`](#subagentrunid)，可选。所属子智能体调用。缺省表示父智能体直接产生。
* `messageId` — `string`，**必填**。所描述的活动消息。
* `activityType` — `string`，**必填**。活动类型。开放字符串，取值由生产方定义。
* `content` — `object`，键开放，**必填**。活动载荷，允许任意键。
* `replace` — `boolean`，可选。快照是否覆盖现有活动内容。按规范，缺省表示覆盖，只有显式 false 才要求保留原内容。此选项不执行合并，增量修改使用 `ACTIVITY_DELTA`。不覆盖时的行为见规范正文。默认为 `true`。

封闭对象。模式拒绝未列出的成员。

组合自 [`BaseEvent`](#baseevent), [`Attributable`](#attributable)，组合后的字段见上文。

### `ActivityDeltaEvent`

增量修改活动消息内容。

**字段**

* `type` — `"ACTIVITY_DELTA"` ([`EventType`](#eventtype))，**必填**。事件类型。每个事件定义都将它限定为唯一值。
* `timestamp` — `integer`（最小值 -9007199254740991，最大值 9007199254740991），可选。事件创建时间。限制在 JSON 数字可无损往返的范围内，只使用整数，确保双方读取的值一致。规范历来未规定单位，因此这里不作限制。实际设置此值的 SDK 均使用自 Unix 纪元起的毫秒数，其他单位即使通过校验也会导致消费方误读。协议不用该值参与计算。
* `rawEvent` — 任意 JSON 值，排除 `null`，可选。转换前的提供方原生事件。原样保留，供调试及需要协议未建模细节的消费方使用。可为任意 JSON 值。
* `metadata` — [`Metadata`](#metadata)，可选。附加到本事件的额外信息。
* `subagentRunId` — [`SubagentRunId`](#subagentrunid)，可选。所属子智能体调用。缺省表示父智能体直接产生。
* `messageId` — `string`，**必填**。要修改的活动消息。
* `activityType` — `string`，**必填**。活动类型。
* `patch` — [`JsonPatch`](#jsonpatch)，**必填**。针对活动内容的 RFC 6902 补丁。

封闭对象。模式拒绝未列出的成员。

组合自 [`BaseEvent`](#baseevent), [`Attributable`](#attributable)，组合后的字段见上文。

### `RawEvent`

原样透传提供方原生事件，供需要协议未建模细节的消费方使用。

**字段**

* `type` — `"RAW"` ([`EventType`](#eventtype))，**必填**。事件类型。每个事件定义都将它限定为唯一值。
* `timestamp` — `integer`（最小值 -9007199254740991，最大值 9007199254740991），可选。事件创建时间。限制在 JSON 数字可无损往返的范围内，只使用整数，确保双方读取的值一致。规范历来未规定单位，因此这里不作限制。实际设置此值的 SDK 均使用自 Unix 纪元起的毫秒数，其他单位即使通过校验也会导致消费方误读。协议不用该值参与计算。
* `rawEvent` — 任意 JSON 值，排除 `null`，可选。转换前的提供方原生事件。原样保留，供调试及需要协议未建模细节的消费方使用。可为任意 JSON 值。
* `metadata` — [`Metadata`](#metadata)，可选。附加到本事件的额外信息。
* `subagentRunId` — [`SubagentRunId`](#subagentrunid)，可选。所属子智能体调用。缺省表示父智能体直接产生。
* `event` — 任意 JSON 值，**必填**。提供方自身的事件。任意 JSON 值，必填，否则透传事件没有内容。
* `source` — `string`，可选。事件来源提供方或框架。

封闭对象。模式拒绝未列出的成员。

组合自 [`BaseEvent`](#baseevent), [`Attributable`](#attributable)，组合后的字段见上文。

### `CustomEvent`

应用自定义事件的协议扩展点。消费方如何处理由应用自行决定。

**字段**

* `type` — `"CUSTOM"` ([`EventType`](#eventtype))，**必填**。事件类型。每个事件定义都将它限定为唯一值。
* `timestamp` — `integer`（最小值 -9007199254740991，最大值 9007199254740991），可选。事件创建时间。限制在 JSON 数字可无损往返的范围内，只使用整数，确保双方读取的值一致。规范历来未规定单位，因此这里不作限制。实际设置此值的 SDK 均使用自 Unix 纪元起的毫秒数，其他单位即使通过校验也会导致消费方误读。协议不用该值参与计算。
* `rawEvent` — 任意 JSON 值，排除 `null`，可选。转换前的提供方原生事件。原样保留，供调试及需要协议未建模细节的消费方使用。可为任意 JSON 值。
* `metadata` — [`Metadata`](#metadata)，可选。附加到本事件的额外信息。
* `subagentRunId` — [`SubagentRunId`](#subagentrunid)，可选。所属子智能体调用。缺省表示父智能体直接产生。
* `name` — `string`，**必填**。自定义事件名称，必填。消费方据此路由值。
* `value` — 任意 JSON 值，**必填**。载荷。任意 JSON 值，必填。

封闭对象。模式拒绝未列出的成员。

组合自 [`BaseEvent`](#baseevent), [`Attributable`](#attributable)，组合后的字段见上文。

### `RunStartedEvent`

开启运行。属于整个运行，不带子智能体归属。

**字段**

* `type` — `"RUN_STARTED"` ([`EventType`](#eventtype))，**必填**。事件类型。每个事件定义都将它限定为唯一值。
* `timestamp` — `integer`（最小值 -9007199254740991，最大值 9007199254740991），可选。事件创建时间。限制在 JSON 数字可无损往返的范围内，只使用整数，确保双方读取的值一致。规范历来未规定单位，因此这里不作限制。实际设置此值的 SDK 均使用自 Unix 纪元起的毫秒数，其他单位即使通过校验也会导致消费方误读。协议不用该值参与计算。
* `rawEvent` — 任意 JSON 值，排除 `null`，可选。转换前的提供方原生事件。原样保留，供调试及需要协议未建模细节的消费方使用。可为任意 JSON 值。
* `metadata` — [`Metadata`](#metadata)，可选。附加到本事件的额外信息。
* `threadId` — `string`，**必填**。本次运行所属会话。
* `runId` — `string`，**必填**。标识本次运行。
* `protocolVersion` — `string`，可选。生产方使用的协议版本，如“1.0”。双方各声明自己的版本，生产方不照抄输入，消费方可立即发现降级。缺省表示生产方早于版本声明机制。
* `parentRunId` — `string`，可选。当智能体通过独立运行调用另一智能体，而非在本次运行内委派子智能体时，指发起本次运行的父运行。
* `input` — [`RunAgentInput`](#runagentinput)，可选。回显启动运行的请求，供未发起请求的消费方了解请求内容。

封闭对象。模式拒绝未列出的成员。

组合自 [`BaseEvent`](#baseevent)，组合后的字段见上文。

### `RunFinishedEvent`

关闭未失败的运行。属于整个运行，不带子智能体归属。

**字段**

* `type` — `"RUN_FINISHED"` ([`EventType`](#eventtype))，**必填**。事件类型。每个事件定义都将它限定为唯一值。
* `timestamp` — `integer`（最小值 -9007199254740991，最大值 9007199254740991），可选。事件创建时间。限制在 JSON 数字可无损往返的范围内，只使用整数，确保双方读取的值一致。规范历来未规定单位，因此这里不作限制。实际设置此值的 SDK 均使用自 Unix 纪元起的毫秒数，其他单位即使通过校验也会导致消费方误读。协议不用该值参与计算。
* `rawEvent` — 任意 JSON 值，排除 `null`，可选。转换前的提供方原生事件。原样保留，供调试及需要协议未建模细节的消费方使用。可为任意 JSON 值。
* `metadata` — [`Metadata`](#metadata)，可选。附加到本事件的额外信息。
* `threadId` — `string`，**必填**。本次运行所属会话。
* `runId` — `string`，**必填**。要关闭的运行。
* `result` — 任意 JSON 值，排除 `null`，可选。运行返回值（若有），可为任意 JSON 值。
* `outcome` — [`RunFinishedOutcome`](#runfinishedoutcome)，可选。运行结束原因。缺省表示成功，因此引入结果之前的生产方已合规。
* `usage` — 数组，元素为 [`TokenUsage`](#tokenusage)，可选。运行词元用量。每个提供方与模型组合单独一条记录，消费方可累加求总量。按运行划界，包含运行内所有模型调用及子智能体调用。通过 `parentRunId` 关联的独立运行在自己的终止事件上报告用量。恢复运行只报告自身调用，不含中断运行的调用。

封闭对象。模式拒绝未列出的成员。

组合自 [`BaseEvent`](#baseevent)，组合后的字段见上文。

### `RunErrorEvent`

结束失败的运行。属于整个运行，不带子智能体归属。若子智能体失败而运行继续，则改报 `SUBAGENT_ERROR`。

**字段**

* `type` — `"RUN_ERROR"` ([`EventType`](#eventtype))，**必填**。事件类型。每个事件定义都将它限定为唯一值。
* `timestamp` — `integer`（最小值 -9007199254740991，最大值 9007199254740991），可选。事件创建时间。限制在 JSON 数字可无损往返的范围内，只使用整数，确保双方读取的值一致。规范历来未规定单位，因此这里不作限制。实际设置此值的 SDK 均使用自 Unix 纪元起的毫秒数，其他单位即使通过校验也会导致消费方误读。协议不用该值参与计算。
* `rawEvent` — 任意 JSON 值，排除 `null`，可选。转换前的提供方原生事件。原样保留，供调试及需要协议未建模细节的消费方使用。可为任意 JSON 值。
* `metadata` — [`Metadata`](#metadata)，可选。附加到本事件的额外信息。
* `message` — `string`，**必填**。供人阅读的错误说明。
* `code` — `string`，可选。机器可读的错误码。开放字符串，协议未限定词表。
* `usage` — 数组，元素为 [`TokenUsage`](#tokenusage)，可选。运行在故障前已完成一次或多次模型调用时，报告此前累积的词元用量。范围同 `RUN_FINISHED`，包含子智能体调用。

封闭对象。模式拒绝未列出的成员。

组合自 [`BaseEvent`](#baseevent)，组合后的字段见上文。

### `StepStartedEvent`

在运行内开启具名步骤，供框架需要展示步骤的生产方使用。

**字段**

* `type` — `"STEP_STARTED"` ([`EventType`](#eventtype))，**必填**。事件类型。每个事件定义都将它限定为唯一值。
* `timestamp` — `integer`（最小值 -9007199254740991，最大值 9007199254740991），可选。事件创建时间。限制在 JSON 数字可无损往返的范围内，只使用整数，确保双方读取的值一致。规范历来未规定单位，因此这里不作限制。实际设置此值的 SDK 均使用自 Unix 纪元起的毫秒数，其他单位即使通过校验也会导致消费方误读。协议不用该值参与计算。
* `rawEvent` — 任意 JSON 值，排除 `null`，可选。转换前的提供方原生事件。原样保留，供调试及需要协议未建模细节的消费方使用。可为任意 JSON 值。
* `metadata` — [`Metadata`](#metadata)，可选。附加到本事件的额外信息。
* `subagentRunId` — [`SubagentRunId`](#subagentrunid)，可选。所属子智能体调用。缺省表示父智能体直接产生。
* `stepName` — `string`，**必填**。步骤名称，同时用作标识符。对应的 `STEP_FINISHED` 携带同名。

封闭对象。模式拒绝未列出的成员。

组合自 [`BaseEvent`](#baseevent), [`Attributable`](#attributable)，组合后的字段见上文。

### `StepFinishedEvent`

关闭具名步骤。

**字段**

* `type` — `"STEP_FINISHED"` ([`EventType`](#eventtype))，**必填**。事件类型。每个事件定义都将它限定为唯一值。
* `timestamp` — `integer`（最小值 -9007199254740991，最大值 9007199254740991），可选。事件创建时间。限制在 JSON 数字可无损往返的范围内，只使用整数，确保双方读取的值一致。规范历来未规定单位，因此这里不作限制。实际设置此值的 SDK 均使用自 Unix 纪元起的毫秒数，其他单位即使通过校验也会导致消费方误读。协议不用该值参与计算。
* `rawEvent` — 任意 JSON 值，排除 `null`，可选。转换前的提供方原生事件。原样保留，供调试及需要协议未建模细节的消费方使用。可为任意 JSON 值。
* `metadata` — [`Metadata`](#metadata)，可选。附加到本事件的额外信息。
* `subagentRunId` — [`SubagentRunId`](#subagentrunid)，可选。所属子智能体调用。缺省表示父智能体直接产生。
* `stepName` — `string`，**必填**。要关闭的步骤。

封闭对象。模式拒绝未列出的成员。

组合自 [`BaseEvent`](#baseevent), [`Attributable`](#attributable)，组合后的字段见上文。

### `ReasoningStartEvent`

开启推理区间。一个区间可含多条推理消息。

**字段**

* `type` — `"REASONING_START"` ([`EventType`](#eventtype))，**必填**。事件类型。每个事件定义都将它限定为唯一值。
* `timestamp` — `integer`（最小值 -9007199254740991，最大值 9007199254740991），可选。事件创建时间。限制在 JSON 数字可无损往返的范围内，只使用整数，确保双方读取的值一致。规范历来未规定单位，因此这里不作限制。实际设置此值的 SDK 均使用自 Unix 纪元起的毫秒数，其他单位即使通过校验也会导致消费方误读。协议不用该值参与计算。
* `rawEvent` — 任意 JSON 值，排除 `null`，可选。转换前的提供方原生事件。原样保留，供调试及需要协议未建模细节的消费方使用。可为任意 JSON 值。
* `metadata` — [`Metadata`](#metadata)，可选。附加到本事件的额外信息。
* `subagentRunId` — [`SubagentRunId`](#subagentrunid)，可选。所属子智能体调用。缺省表示父智能体直接产生。
* `messageId` — `string`，**必填**。所开启的区间。

封闭对象。模式拒绝未列出的成员。

组合自 [`BaseEvent`](#baseevent), [`Attributable`](#attributable)，组合后的字段见上文。

### `ReasoningMessageStartEvent`

开启流式推理消息。

**字段**

* `type` — `"REASONING_MESSAGE_START"` ([`EventType`](#eventtype))，**必填**。事件类型。每个事件定义都将它限定为唯一值。
* `timestamp` — `integer`（最小值 -9007199254740991，最大值 9007199254740991），可选。事件创建时间。限制在 JSON 数字可无损往返的范围内，只使用整数，确保双方读取的值一致。规范历来未规定单位，因此这里不作限制。实际设置此值的 SDK 均使用自 Unix 纪元起的毫秒数，其他单位即使通过校验也会导致消费方误读。协议不用该值参与计算。
* `rawEvent` — 任意 JSON 值，排除 `null`，可选。转换前的提供方原生事件。原样保留，供调试及需要协议未建模细节的消费方使用。可为任意 JSON 值。
* `metadata` — [`Metadata`](#metadata)，可选。附加到本事件的额外信息。
* `subagentRunId` — [`SubagentRunId`](#subagentrunid)，可选。所属子智能体调用。缺省表示父智能体直接产生。
* `messageId` — `string`，**必填**。本条流正在构建的推理消息。
* `role` — `"reasoning"`，**必填**。固定值。沿用 SDK 要求，必须显式填写，不设默认值。

封闭对象。模式拒绝未列出的成员。

组合自 [`BaseEvent`](#baseevent), [`Attributable`](#attributable)，组合后的字段见上文。

### `ReasoningMessageContentEvent`

向流式推理消息追加片段。

**字段**

* `type` — `"REASONING_MESSAGE_CONTENT"` ([`EventType`](#eventtype))，**必填**。事件类型。每个事件定义都将它限定为唯一值。
* `timestamp` — `integer`（最小值 -9007199254740991，最大值 9007199254740991），可选。事件创建时间。限制在 JSON 数字可无损往返的范围内，只使用整数，确保双方读取的值一致。规范历来未规定单位，因此这里不作限制。实际设置此值的 SDK 均使用自 Unix 纪元起的毫秒数，其他单位即使通过校验也会导致消费方误读。协议不用该值参与计算。
* `rawEvent` — 任意 JSON 值，排除 `null`，可选。转换前的提供方原生事件。原样保留，供调试及需要协议未建模细节的消费方使用。可为任意 JSON 值。
* `metadata` — [`Metadata`](#metadata)，可选。附加到本事件的额外信息。
* `subagentRunId` — [`SubagentRunId`](#subagentrunid)，可选。所属子智能体调用。缺省表示父智能体直接产生。
* `messageId` — `string`，**必填**。片段所属推理消息。
* `delta` — `string`，**必填**。要追加的片段，可以为空字符串。

封闭对象。模式拒绝未列出的成员。

组合自 [`BaseEvent`](#baseevent), [`Attributable`](#attributable)，组合后的字段见上文。

### `ReasoningMessageEndEvent`

关闭流式推理消息。

**字段**

* `type` — `"REASONING_MESSAGE_END"` ([`EventType`](#eventtype))，**必填**。事件类型。每个事件定义都将它限定为唯一值。
* `timestamp` — `integer`（最小值 -9007199254740991，最大值 9007199254740991），可选。事件创建时间。限制在 JSON 数字可无损往返的范围内，只使用整数，确保双方读取的值一致。规范历来未规定单位，因此这里不作限制。实际设置此值的 SDK 均使用自 Unix 纪元起的毫秒数，其他单位即使通过校验也会导致消费方误读。协议不用该值参与计算。
* `rawEvent` — 任意 JSON 值，排除 `null`，可选。转换前的提供方原生事件。原样保留，供调试及需要协议未建模细节的消费方使用。可为任意 JSON 值。
* `metadata` — [`Metadata`](#metadata)，可选。附加到本事件的额外信息。
* `subagentRunId` — [`SubagentRunId`](#subagentrunid)，可选。所属子智能体调用。缺省表示父智能体直接产生。
* `messageId` — `string`，**必填**。要关闭的推理消息。

封闭对象。模式拒绝未列出的成员。

组合自 [`BaseEvent`](#baseevent), [`Attributable`](#attributable)，组合后的字段见上文。

### `ReasoningMessageChunkEvent`

推理消息开始、内容和结束序列的简写。

**字段**

* `type` — `"REASONING_MESSAGE_CHUNK"` ([`EventType`](#eventtype))，**必填**。事件类型。每个事件定义都将它限定为唯一值。
* `timestamp` — `integer`（最小值 -9007199254740991，最大值 9007199254740991），可选。事件创建时间。限制在 JSON 数字可无损往返的范围内，只使用整数，确保双方读取的值一致。规范历来未规定单位，因此这里不作限制。实际设置此值的 SDK 均使用自 Unix 纪元起的毫秒数，其他单位即使通过校验也会导致消费方误读。协议不用该值参与计算。
* `rawEvent` — 任意 JSON 值，排除 `null`，可选。转换前的提供方原生事件。原样保留，供调试及需要协议未建模细节的消费方使用。可为任意 JSON 值。
* `metadata` — [`Metadata`](#metadata)，可选。附加到本事件的额外信息。
* `subagentRunId` — [`SubagentRunId`](#subagentrunid)，可选。所属子智能体调用。缺省表示父智能体直接产生。
* `messageId` — `string`，可选。分块所属推理消息。缺省则延续已开启的推理消息。
* `delta` — `string`，可选。要追加的片段，可以为空字符串。

封闭对象。模式拒绝未列出的成员。

组合自 [`BaseEvent`](#baseevent), [`Attributable`](#attributable)，组合后的字段见上文。

### `ReasoningEndEvent`

关闭推理区间。

**字段**

* `type` — `"REASONING_END"` ([`EventType`](#eventtype))，**必填**。事件类型。每个事件定义都将它限定为唯一值。
* `timestamp` — `integer`（最小值 -9007199254740991，最大值 9007199254740991），可选。事件创建时间。限制在 JSON 数字可无损往返的范围内，只使用整数，确保双方读取的值一致。规范历来未规定单位，因此这里不作限制。实际设置此值的 SDK 均使用自 Unix 纪元起的毫秒数，其他单位即使通过校验也会导致消费方误读。协议不用该值参与计算。
* `rawEvent` — 任意 JSON 值，排除 `null`，可选。转换前的提供方原生事件。原样保留，供调试及需要协议未建模细节的消费方使用。可为任意 JSON 值。
* `metadata` — [`Metadata`](#metadata)，可选。附加到本事件的额外信息。
* `subagentRunId` — [`SubagentRunId`](#subagentrunid)，可选。所属子智能体调用。缺省表示父智能体直接产生。
* `messageId` — `string`，**必填**。要关闭的区间。

封闭对象。模式拒绝未列出的成员。

组合自 [`BaseEvent`](#baseevent), [`Attributable`](#attributable)，组合后的字段见上文。

### `ReasoningEncryptedValueEvent`

承载提供方的不透明加密推理产物。消费方存储后在后续轮次回传，无法读取。

**字段**

* `type` — `"REASONING_ENCRYPTED_VALUE"` ([`EventType`](#eventtype))，**必填**。事件类型。每个事件定义都将它限定为唯一值。
* `timestamp` — `integer`（最小值 -9007199254740991，最大值 9007199254740991），可选。事件创建时间。限制在 JSON 数字可无损往返的范围内，只使用整数，确保双方读取的值一致。规范历来未规定单位，因此这里不作限制。实际设置此值的 SDK 均使用自 Unix 纪元起的毫秒数，其他单位即使通过校验也会导致消费方误读。协议不用该值参与计算。
* `rawEvent` — 任意 JSON 值，排除 `null`，可选。转换前的提供方原生事件。原样保留，供调试及需要协议未建模细节的消费方使用。可为任意 JSON 值。
* `metadata` — [`Metadata`](#metadata)，可选。附加到本事件的额外信息。
* `subagentRunId` — [`SubagentRunId`](#subagentrunid)，可选。所属子智能体调用。缺省表示父智能体直接产生。
* `subtype` — [`ReasoningEncryptedValueSubtype`](#reasoningencryptedvaluesubtype)，**必填**。`entityId` 所指对象的类型，决定值的存储位置。
* `entityId` — `string`，**必填**。此值的归属，根据 `subtype` 指向消息 ID 或工具调用 ID。
* `encryptedValue` — `string`，**必填**。提供方的不透明产物。
* `encryptedValueType` — `string`，可选。生产方为 `encryptedValue` 的产物类型命名，便于恢复正确的提供方内容块。开放字符串，值由生产方定义，消费方随值存储和回传，不作解读。

封闭对象。模式拒绝未列出的成员。

组合自 [`BaseEvent`](#baseevent), [`Attributable`](#attributable)，组合后的字段见上文。

### `SubagentStartedEvent`

宣告子智能体调用开始。此后子智能体产生的事件都携带其 `subagentRunId`，消费方无须回放即可分组。该事件只组合 `BaseEvent`，不组合 `Attributable`，因为这里的 `subagentRunId` 标识子智能体本身，归属外层子智能体则用 `parentSubagentRunId`。

**字段**

* `type` — `"SUBAGENT_STARTED"` ([`EventType`](#eventtype))，**必填**。事件类型。每个事件定义都将它限定为唯一值。
* `timestamp` — `integer`（最小值 -9007199254740991，最大值 9007199254740991），可选。事件创建时间。限制在 JSON 数字可无损往返的范围内，只使用整数，确保双方读取的值一致。规范历来未规定单位，因此这里不作限制。实际设置此值的 SDK 均使用自 Unix 纪元起的毫秒数，其他单位即使通过校验也会导致消费方误读。协议不用该值参与计算。
* `rawEvent` — 任意 JSON 值，排除 `null`，可选。转换前的提供方原生事件。原样保留，供调试及需要协议未建模细节的消费方使用。可为任意 JSON 值。
* `metadata` — [`Metadata`](#metadata)，可选。附加到本事件的额外信息。
* `subagentRunId` — [`SubagentRunId`](#subagentrunid)，**必填**。正在宣告的调用。
* `name` — `string`，**必填**。子智能体名称，与 `subagentRunId` 不同，可跨调用复用。
* `description` — `string`，可选。子智能体用途，供消费方展示。
* `parentSubagentRunId` — [`SubagentRunId`](#subagentrunid)，可选。嵌套委派中发起本次调用的父级子智能体调用。缺省表示父智能体直接发起。
* `parentToolCallId` — `string`，可选。发起子智能体的工具调用。适用于将智能体作为工具提供给模型的情形，消费方无需读取 `rawEvent` 就可关联调用。
* `parentMessageId` — `string`，可选。承载发起该子智能体的工具调用的消息。

封闭对象。模式拒绝未列出的成员。

组合自 [`BaseEvent`](#baseevent)，组合后的字段见上文。

### `SubagentFinishedEvent`

结束本次运行中子智能体调用的当前阶段，原因是工作完成或挂起等待外部输入。

**字段**

* `type` — `"SUBAGENT_FINISHED"` ([`EventType`](#eventtype))，**必填**。事件类型。每个事件定义都将它限定为唯一值。
* `timestamp` — `integer`（最小值 -9007199254740991，最大值 9007199254740991），可选。事件创建时间。限制在 JSON 数字可无损往返的范围内，只使用整数，确保双方读取的值一致。规范历来未规定单位，因此这里不作限制。实际设置此值的 SDK 均使用自 Unix 纪元起的毫秒数，其他单位即使通过校验也会导致消费方误读。协议不用该值参与计算。
* `rawEvent` — 任意 JSON 值，排除 `null`，可选。转换前的提供方原生事件。原样保留，供调试及需要协议未建模细节的消费方使用。可为任意 JSON 值。
* `metadata` — [`Metadata`](#metadata)，可选。附加到本事件的额外信息。
* `subagentRunId` — [`SubagentRunId`](#subagentrunid)，**必填**。要关闭的调用。
* `result` — 任意 JSON 值，排除 `null`，可选。子智能体返回值（若有）。可为任意 JSON 值，与 `RUN_FINISHED.result` 对应。
* `outcome` — [`SubagentFinishedOutcome`](#subagentfinishedoutcome)，可选。本阶段结束原因。缺省表示成功。挂起既不算成功也不算失败，需单独标明，不能根据后续中断推断。

封闭对象。模式拒绝未列出的成员。

组合自 [`BaseEvent`](#baseevent)，组合后的字段见上文。

### `SubagentErrorEvent`

报告子智能体调用失败。父智能体可处理故障并继续运行，因此使用专属事件而非 `RUN_ERROR`。

**字段**

* `type` — `"SUBAGENT_ERROR"` ([`EventType`](#eventtype))，**必填**。事件类型。每个事件定义都将它限定为唯一值。
* `timestamp` — `integer`（最小值 -9007199254740991，最大值 9007199254740991），可选。事件创建时间。限制在 JSON 数字可无损往返的范围内，只使用整数，确保双方读取的值一致。规范历来未规定单位，因此这里不作限制。实际设置此值的 SDK 均使用自 Unix 纪元起的毫秒数，其他单位即使通过校验也会导致消费方误读。协议不用该值参与计算。
* `rawEvent` — 任意 JSON 值，排除 `null`，可选。转换前的提供方原生事件。原样保留，供调试及需要协议未建模细节的消费方使用。可为任意 JSON 值。
* `metadata` — [`Metadata`](#metadata)，可选。附加到本事件的额外信息。
* `subagentRunId` — [`SubagentRunId`](#subagentrunid)，**必填**。失败的调用。
* `message` — `string`，**必填**。供人阅读的错误说明。
* `code` — `string`，可选。机器可读错误码。开放字符串。

封闭对象。模式拒绝未列出的成员。

组合自 [`BaseEvent`](#baseevent)，组合后的字段见上文。

### `Event`

任意 AG-UI 事件。全部成员均属规范要求，没有可选层级，消费方必须支持每种事件。由 `type` 属性区分。

**成员**

* [`TextMessageStartEvent`](#textmessagestartevent)
* [`TextMessageContentEvent`](#textmessagecontentevent)
* [`TextMessageEndEvent`](#textmessageendevent)
* [`TextMessageChunkEvent`](#textmessagechunkevent)
* [`ToolCallStartEvent`](#toolcallstartevent)
* [`ToolCallArgsEvent`](#toolcallargsevent)
* [`ToolCallEndEvent`](#toolcallendevent)
* [`ToolCallChunkEvent`](#toolcallchunkevent)
* [`ToolCallResultEvent`](#toolcallresultevent)
* [`StateSnapshotEvent`](#statesnapshotevent)
* [`StateDeltaEvent`](#statedeltaevent)
* [`MessagesSnapshotEvent`](#messagessnapshotevent)
* [`ActivitySnapshotEvent`](#activitysnapshotevent)
* [`ActivityDeltaEvent`](#activitydeltaevent)
* [`RawEvent`](#rawevent)
* [`CustomEvent`](#customevent)
* [`RunStartedEvent`](#runstartedevent)
* [`RunFinishedEvent`](#runfinishedevent)
* [`RunErrorEvent`](#runerrorevent)
* [`StepStartedEvent`](#stepstartedevent)
* [`StepFinishedEvent`](#stepfinishedevent)
* [`ReasoningStartEvent`](#reasoningstartevent)
* [`ReasoningMessageStartEvent`](#reasoningmessagestartevent)
* [`ReasoningMessageContentEvent`](#reasoningmessagecontentevent)
* [`ReasoningMessageEndEvent`](#reasoningmessageendevent)
* [`ReasoningMessageChunkEvent`](#reasoningmessagechunkevent)
* [`ReasoningEndEvent`](#reasoningendevent)
* [`ReasoningEncryptedValueEvent`](#reasoningencryptedvalueevent)
* [`SubagentStartedEvent`](#subagentstartedevent)
* [`SubagentFinishedEvent`](#subagentfinishedevent)
* [`SubagentErrorEvent`](#subagenterrorevent)

通过 `type` 区分。

## 消息

消息联合与会话历史存储的消息类型。

### `TextMessageRole`

流式文本消息允许的角色。不包括 tool，后者由 `TOOL_CALL_RESULT` 承载，不作为文本流式发送。

**允许值**

`developer` · `system` · `assistant` · `user`

### `DeveloperMessage`

应用开发者的指令。

**字段**

* `subagentRunId` — [`SubagentRunId`](#subagentrunid)，可选。所属子智能体调用。缺省表示父智能体直接产生。
* `id` — `string`，**必填**。在会话内标识消息。
* `role` — `"developer"`，**必填**。发送者角色。每个消息定义将其限定为唯一值。
* `name` — `string`，可选。发送者可选显示名。
* `encryptedValue` — `string`，可选。属于本消息的提供方不透明产物，由消费方保存并在后续轮次回传。
* `encryptedValueType` — `string`，可选。生产方定义的 `encryptedValue` 产物类型。消费方随值保存并回传，不作解读。
* `metadata` — [`Metadata`](#metadata)，可选。本消息的附加信息。
* `content` — `string`，**必填**。指令。必填，否则开发者消息没有内容。

封闭对象。模式拒绝未列出的成员。

组合自 [`BaseMessage`](#basemessage), [`Attributable`](#attributable)，组合后的字段见上文。

### `SystemMessage`

系统指令。

**字段**

* `subagentRunId` — [`SubagentRunId`](#subagentrunid)，可选。所属子智能体调用。缺省表示父智能体直接产生。
* `id` — `string`，**必填**。在会话内标识消息。
* `role` — `"system"`，**必填**。发送者角色。每个消息定义将其限定为唯一值。
* `name` — `string`，可选。发送者可选显示名。
* `encryptedValue` — `string`，可选。属于本消息的提供方不透明产物，由消费方保存并在后续轮次回传。
* `encryptedValueType` — `string`，可选。生产方定义的 `encryptedValue` 产物类型。消费方随值保存并回传，不作解读。
* `metadata` — [`Metadata`](#metadata)，可选。本消息的附加信息。
* `content` — `string`，**必填**。指令。必填。

封闭对象。模式拒绝未列出的成员。

组合自 [`BaseMessage`](#basemessage), [`Attributable`](#attributable)，组合后的字段见上文。

### `AssistantMessage`

智能体发送的消息。某一轮可能仅包含工具调用，因此内容可选。

**字段**

* `subagentRunId` — [`SubagentRunId`](#subagentrunid)，可选。所属子智能体调用。缺省表示父智能体直接产生。
* `id` — `string`，**必填**。在会话内标识消息。
* `role` — `"assistant"`，**必填**。发送者角色。每个消息定义将其限定为唯一值。
* `name` — `string`，可选。发送者可选显示名。
* `encryptedValue` — `string`，可选。属于本消息的提供方不透明产物，由消费方保存并在后续轮次回传。
* `encryptedValueType` — `string`，可选。生产方定义的 `encryptedValue` 产物类型。消费方随值保存并回传，不作解读。
* `metadata` — [`Metadata`](#metadata)，可选。本消息的附加信息。
* `content` — `string`，可选。智能体说出的内容（若有）。
* `toolCalls` — 数组，元素为 [`ToolCall`](#toolcall)，可选。本轮发起的工具调用。

封闭对象。模式拒绝未列出的成员。

组合自 [`BaseMessage`](#basemessage), [`Attributable`](#attributable)，组合后的字段见上文。

### `UserMessage`

应用用户发送的消息。

**字段**

* `subagentRunId` — [`SubagentRunId`](#subagentrunid)，可选。所属子智能体调用。缺省表示父智能体直接产生。
* `id` — `string`，**必填**。在会话内标识消息。
* `role` — `"user"`，**必填**。发送者角色。每个消息定义将其限定为唯一值。
* `name` — `string`，可选。发送者可选显示名。
* `encryptedValue` — `string`，可选。属于本消息的提供方不透明产物，由消费方保存并在后续轮次回传。
* `encryptedValueType` — `string`，可选。生产方定义的 `encryptedValue` 产物类型。消费方随值保存并回传，不作解读。
* `metadata` — [`Metadata`](#metadata)，可选。本消息的附加信息。
* `content` — `string` | 数组，元素为 [`ContentPart`](#contentpart)，**必填**。用户发送的纯文本，或多模态消息的有序内容部分列表。

封闭对象。模式拒绝未列出的成员。

组合自 [`BaseMessage`](#basemessage), [`Attributable`](#attributable)，组合后的字段见上文。

### `ToolMessage`

以会话消息形式呈现工具返回值。由于不携带名称，单独定义，不组合 `BaseMessage`。

**字段**

* `subagentRunId` — [`SubagentRunId`](#subagentrunid)，可选。所属子智能体调用。缺省表示父智能体直接产生。
* `id` — `string`，**必填**。标识消息。
* `role` — `"tool"`，**必填**。固定值。本消息未组合 `BaseMessage`，故在此声明。
* `content` — `string` | 数组，元素为 [`ContentPart`](#contentpart)，**必填**。工具返回的纯文本或有序内容部分列表。结构化数据序列化为文本，媒体单独作为内容部分传递。
* `toolCallId` — `string`，**必填**。此消息回答的调用。
* `error` — `string`，可选。工具失败时的原因。与内容并存，以便失败时保留部分结果。
* `encryptedValue` — `string`，可选。属于本消息的提供方不透明产物。
* `encryptedValueType` — `string`，可选。生产方定义的 `encryptedValue` 产物类型。消费方随值保存并回传，不作解读。
* `metadata` — [`Metadata`](#metadata)，可选。本消息的附加信息。

封闭对象。模式拒绝未列出的成员。

组合自 [`Attributable`](#attributable)，组合后的字段见上文。

### `ActivityMessage`

会话内容之外的结构化进度，以消息形式保留其在序列中的位置。内容是对象而非字符串，因此单独定义，不组合 `BaseMessage`。

**字段**

* `subagentRunId` — [`SubagentRunId`](#subagentrunid)，可选。所属子智能体调用。缺省表示父智能体直接产生。
* `id` — `string`，**必填**。标识消息。
* `role` — `"activity"`，**必填**。固定值。本消息未组合 `BaseMessage`，故在此声明。
* `activityType` — `string`，**必填**。活动类型。开放字符串，由生产方定义。
* `content` — `object`，键开放，**必填**。活动载荷，允许任意键。
* `metadata` — [`Metadata`](#metadata)，可选。本消息的附加信息。

封闭对象。模式拒绝未列出的成员。

组合自 [`Attributable`](#attributable)，组合后的字段见上文。

### `ReasoningMessage`

以消息形式保存的智能体推理片段。由于不含名称，单独定义，不组合 `BaseMessage`。

**字段**

* `subagentRunId` — [`SubagentRunId`](#subagentrunid)，可选。所属子智能体调用。缺省表示父智能体直接产生。
* `id` — `string`，**必填**。标识消息。
* `role` — `"reasoning"`，**必填**。固定值。本消息未组合 `BaseMessage`，故在此声明。
* `content` — `string`，**必填**。推理文本。
* `encryptedValue` — `string`，可选。属于本消息的提供方不透明推理产物。
* `encryptedValueType` — `string`，可选。生产方定义的 `encryptedValue` 产物类型，例如隐去内容的推理或内容签名。消费方随值保存并回传，不作解读。
* `metadata` — [`Metadata`](#metadata)，可选。本消息的附加信息。

封闭对象。模式拒绝未列出的成员。

组合自 [`Attributable`](#attributable)，组合后的字段见上文。

### `Message`

会话中的任意消息，按角色区分。

**成员**

* [`DeveloperMessage`](#developermessage)
* [`SystemMessage`](#systemmessage)
* [`AssistantMessage`](#assistantmessage)
* [`UserMessage`](#usermessage)
* [`ToolMessage`](#toolmessage)
* [`ActivityMessage`](#activitymessage)
* [`ReasoningMessage`](#reasoningmessage)

通过 `role` 区分。

### `Role`

已生成消息可具有的全部角色。

**允许值**

`developer` · `system` · `assistant` · `user` · `tool` · `activity` · `reasoning`

## 运行输入

启动运行的请求及其独有类型。行为见[运行输入](https://docs.ag-ui.com/spec/draft/basic/run-input.md)。

### `TextPart`

文本部分。

**字段**

* `type` — `"text"`，**必填**。判别字段。
* `id` — `string`，可选。在所属消息内标识此部分。当前可选，尚无读取方。预留给助手消息支持内容部分后，将流式部分与历史中的对应条目匹配。
* `text` — `string`，**必填**。文本内容。
* `metadata` — 任意 JSON 值，排除 `null`，可选。此部分的附加信息。与媒体部分一样不限内容。例如文本搜索结果的来源和标题可放在这里，协议无需单独定义搜索结果部分。

封闭对象。模式拒绝未列出的成员。

### `DataSource`

内联传递的字节。

**字段**

* `type` — `"data"`，**必填**。判别字段。
* `value` — `string`，**必填**。经 base64 编码的字节。2020-12 版中 `contentEncoding` 是注解，不构成约束，格式错误的字符串仍能通过校验，由解码器负责拒绝。编码为 `base64`。
* `mimeType` — `string`，**必填**。字节的媒体类型。与 URL 来源不同，这里必须填写，因为消费方无法通过其他方式确定读取方法。

封闭对象。模式拒绝未列出的成员。

### `UrlSource`

以 URL 引用的字节，由需要的一方自行获取。

**字段**

* `type` — `"url"`，**必填**。判别字段。
* `value` — `string`，**必填**。URL。不限制 URI 格式，以免拒绝生产方正在使用的方案。
* `mimeType` — `string`，可选。资源的媒体类型（若已知）。响应也能说明类型，因此可选。

封闭对象。模式拒绝未列出的成员。

### `FileSource`

字节已在提供方存储，通过其签发的句柄引用，例如 OpenAI 或 Anthropic 文件 ID、Gemini 文件 URI 或只有该提供方能读的存储 URL。无需传输或获取字节。只有签发方能解析句柄，其他对端无法使用时与其他不可用部分一样丢弃。

**字段**

* `type` — `"file"`，**必填**。判别字段。
* `value` — `string`，**必填**。提供方签发的原始句柄。不透明，消费方不得抓取、解析或从中读取协议方案。
* `provider` — `string`，可选。签发方（若已知）。智能体知道自己对接的提供方，因此可选。若填写，应使用 `TokenUsage.provider` 的小写厂商 ID（openai、anthropic、google），便于对端发送前判断能否使用句柄。
* `mimeType` — `string`，可选。文件类型（若已知）。存储字节的提供方知道类型，因此可选。

封闭对象。模式拒绝未列出的成员。

### `PartSource`

媒体部分的字节来源，包括内联、URL 引用或提供方已存储并签发的句柄。

**成员**

* [`DataSource`](#datasource)
* [`UrlSource`](#urlsource)
* [`FileSource`](#filesource)

通过 `type` 区分。

### `ImagePart`

图片部分。

**字段**

* `type` — `"image"`，**必填**。判别字段。
* `id` — `string`，可选。在消息内标识该部分。可选，尚无读取方，与文本部分一样预留。
* `source` — [`PartSource`](#partsource)，**必填**。图片来源。
* `metadata` — 任意 JSON 值，排除 `null`，可选。此部分的附加信息。沿用 SDK 声明的 unknown 类型，不限制为对象。该差异已列入 README 的已知差异，暂未统一。

封闭对象。模式拒绝未列出的成员。

### `AudioPart`

音频部分。

**字段**

* `type` — `"audio"`，**必填**。判别字段。
* `id` — `string`，可选。在消息内标识该部分。可选，尚无读取方，与文本部分一样预留。
* `source` — [`PartSource`](#partsource)，**必填**。音频来源。
* `metadata` — 任意 JSON 值，排除 `null`，可选。此部分的附加信息。与其他媒体部分一样，不限制类型。

封闭对象。模式拒绝未列出的成员。

### `VideoPart`

视频部分。

**字段**

* `type` — `"video"`，**必填**。判别字段。
* `id` — `string`，可选。在消息内标识该部分。可选，尚无读取方，与文本部分一样预留。
* `source` — [`PartSource`](#partsource)，**必填**。视频来源。
* `metadata` — 任意 JSON 值，排除 `null`，可选。此部分的附加信息。与其他媒体部分一样，不限制类型。

封闭对象。模式拒绝未列出的成员。

### `DocumentPart`

文档部分。

**字段**

* `type` — `"document"`，**必填**。判别字段。
* `id` — `string`，可选。在消息内标识该部分。可选，尚无读取方，与文本部分一样预留。
* `source` — [`PartSource`](#partsource)，**必填**。文档来源。
* `metadata` — 任意 JSON 值，排除 `null`，可选。此部分的附加信息。与其他媒体部分一样，不限制类型。

封闭对象。模式拒绝未列出的成员。

### `ContentPart`

消息正文的一部分，可来自用户消息或工具返回的工具消息，按 `type` 区分。同一部分既可随用户消息进入模型，也可随工具结果从流中输出，因此按内容命名，不区分方向。

**成员**

* [`TextPart`](#textpart)
* [`ImagePart`](#imagepart)
* [`AudioPart`](#audiopart)
* [`VideoPart`](#videopart)
* [`DocumentPart`](#documentpart)

通过 `type` 区分。

### `Tool`

智能体可调用的工具。

**字段**

* `name` — `string`，**必填**。供智能体调用的工具名称。
* `description` — `string`，**必填**。工具功能，供智能体判断何时使用。
* `parameters` — 任意 JSON 值，排除 `null`，可选。描述工具参数的 JSON Schema。协议原样传递，不限制或校验其内容。三种 SDK 都将其视为可选，无参数工具也无须声明。对智能体而言，省略与空模式等价。
* `metadata` — [`Metadata`](#metadata)，可选。工具附加信息，供消费方附加自己的渲染或路由信息。

封闭对象。模式拒绝未列出的成员。

### `Context`

为本次运行提供给智能体的具名背景信息，与会话分开。

**字段**

* `description` — `string`，**必填**。上下文描述，供智能体理解。
* `value` — `string`，**必填**。上下文本身。

封闭对象。模式拒绝未列出的成员。

### `ResumeEntry`

继续运行时对某个中断的回答。

**字段**

* `interruptId` — `string`，**必填**。要回答的中断。
* `status` — `"resolved"` | `"cancelled"`，**必填**。中断是已回答还是已放弃。
* `payload` — 任意 JSON 值，排除 `null`，可选。智能体请求并将据此行动的答案。可为任意 JSON 值。
* `metadata` — [`Metadata`](#metadata)，可选。响应信封信息，例如签名或路由键。答案本身由 `payload` 承载。

封闭对象。模式拒绝未列出的成员。

### `RunAgentInput`

请求运行智能体。也可通过 `RUN_STARTED.input` 回显。只有 `threadId`、`runId` 和 `messages` 必填，三种 SDK 对此已有共识。`tools` 和 `context` 缺省与空数组等价，强制填写也无法发现额外错误。

**字段**

* `threadId` — `string`，**必填**。本次运行所属会话。
* `runId` — `string`，**必填**。标识本次运行。
* `protocolVersion` — `string`，可选。消费方的协议版本，如“1.0”。缺省表示输入早于版本机制，双方按规范正文中的版本规则处理。版本随消息在带内传递，便于记录后的交互自行说明版本。
* `parentRunId` — `string`，可选。发起本次运行的父运行。
* `state` — [`State`](#state)，排除 `null`，可选。运行初始状态。
* `messages` — 数组，元素为 [`Message`](#message)，**必填**。按顺序列出至今的会话。
* `tools` — 数组，元素为 [`Tool`](#tool)，可选。智能体可调用的工具。缺省表示没有。
* `context` — 数组，元素为 [`Context`](#context)，可选。运行所需的背景信息。缺省表示没有。
* `forwardedProps` — 任意 JSON 值，排除 `null`，可选。原样透传给智能体的应用专用值。可为任意 JSON 值。
* `resume` — 数组，元素为 [`ResumeEntry`](#resumeentry)，可选。若继续此前被中断的运行，提供对那些中断的回答。

封闭对象。模式拒绝未列出的成员。

## 结果与中断

运行和子智能体如何报告结束原因，以及中断的运行正在等待什么。行为见[中断与恢复](https://docs.ag-ui.com/spec/draft/basic/patterns/interrupt-resume.md)。

### `RunFinishedSuccessOutcome`

运行已完成。与结果缺省等价。该对象封闭，不能携带挂起结果的中断，因为成功与仍有待处理中断相矛盾。已完成的运行仍可能有前端工具调用等待应用回答，通过 `pendingToolCallIds` 列出。

**字段**

* `type` — `"success"`，**必填**。判别字段。
* `pendingToolCallIds` — 数组，元素为 `string`，可选。按发起顺序列出本次运行开启且未收到 `TOOL_CALL_RESULT` 的调用，供应用在下次输入的消息中回答。缺省或为空表示生产方未列出，消费方从流中推导。否则列表必须与流一致。因前端工具调用而停止的运行已完成，是否继续线程由应用决定，生产方只报告已知信息，因此该字段位于成功结果中。每项均为 `TOOL_CALL_START` 携带的工具调用 ID。

封闭对象。模式拒绝未列出的成员。

### `Interrupt`

运行继续前需要的外部输入，如批准或缺失值。

**字段**

* `subagentRunId` — [`SubagentRunId`](#subagentrunid)，可选。所属子智能体调用。缺省表示父智能体直接产生。
* `id` — `string`，**必填**。标识中断，恢复条目通过此 ID 回答。
* `reason` — `string`，**必填**。运行停止原因。开放字符串，协议不尝试枚举智能体可能需要输入的所有原因。
* `message` — `string`，可选。供回答者阅读的提示。
* `toolCallId` — `string`，可选。若为工具审批，此字段指明相关工具调用。
* `responseSchema` — `object`，键开放，可选。描述预期答案的 JSON Schema，供消费方生成表单。协议原样传递，不校验模式内容。TypeScript 和 Python 都要求对象，因此这里也限于对象。 .NET 和最初的模式需求则允许任意 JSON。采用较严格的限制可避免接受参考客户端会拒绝的文档，代价是排除了 JSON Schema 允许的布尔模式，例如以 true 表示接受任意答案。此差异已记录，尚未统一。
* `expiresAt` — `string`，可选。中断不再接受回答的时间。现有生产方格式不一，为兼容现有流，不强制日期时间格式。约定使用 ISO 8601。消费方会按日期解析后进行比较，非日期值可能使中断看似永不过期。
* `metadata` — [`Metadata`](#metadata)，可选。附加到本中断的额外信息。

封闭对象。模式拒绝未列出的成员。

组合自 [`Attributable`](#attributable)，组合后的字段见上文。

### `RunFinishedInterruptOutcome`

运行暂停，等待外部输入。恢复时需启动新运行，通过恢复条目回答这些中断。

**字段**

* `type` — `"interrupt"`，**必填**。判别字段。
* `interrupts` — 数组，元素为 [`Interrupt`](#interrupt)（最小值 1)，**必填**。运行等待的内容。至少一项，否则消费方无从回答。

封闭对象。模式拒绝未列出的成员。

### `RunFinishedCancelledOutcome`

运行在完成前由执行方主动停止，未发生故障。既未成功也未中断，没有返回结果，也不等待输入，线程的下一次运行是普通新运行。该对象封闭，不能携带中断。由于消费方会把未知结果剔除后当作成功，必须在 1.0 之前加入此结果，避免日后取消的运行被所有 1.0 消费方当作已完成。

**字段**

* `type` — `"cancelled"`，**必填**。判别字段。

封闭对象。模式拒绝未列出的成员。

### `RunFinishedOutcome`

运行结束的原因。

**成员**

* [`RunFinishedSuccessOutcome`](#runfinishedsuccessoutcome)
* [`RunFinishedInterruptOutcome`](#runfinishedinterruptoutcome)
* [`RunFinishedCancelledOutcome`](#runfinishedcancelledoutcome)

通过 `type` 区分。

### `SubagentFinishedSuccessOutcome`

子智能体已完成工作，等同于结果缺省。

**字段**

* `type` — `"success"`，**必填**。判别字段。

封闭对象。模式拒绝未列出的成员。

### `SubagentFinishedSuspendedOutcome`

子智能体暂停等待外部输入。它在当前流中的工作已结束，后续运行可在中断获答后继续同一次调用。

**字段**

* `type` — `"suspended"`，**必填**。判别字段。
* `interruptIds` — 数组，元素为 `string`，可选。此子智能体自行发起的运行级中断。列表可空或缺省，因为因后代中断而挂起的子智能体本身没有中断。每项为一个 `Interrupt.id`。

封闭对象。模式拒绝未列出的成员。

### `SubagentFinishedOutcome`

子智能体在本次运行中的阶段结束原因，对应下一层级的 `RunFinishedOutcome`。

**成员**

* [`SubagentFinishedSuccessOutcome`](#subagentfinishedsuccessoutcome)
* [`SubagentFinishedSuspendedOutcome`](#subagentfinishedsuspendedoutcome)

通过 `type` 区分。

## 通用类型

以上各节共享的类型。

### `Metadata`

附加到事件、消息、工具调用、工具、中断或恢复条目的信息。允许任意键，每个键可对应任意 JSON 值，包括有实际含义的 null。对象自身可缺省，但存在时不得为 null。按约定，`ag-ui` 键留作协议自用。若强制校验该键的值，就会违背键开放原则。

**类型** 为 `object`，键开放

### `SubagentRunId`

单次子智能体调用的不透明句柄。同一子智能体调用两次会获得不同的值，不能作为可复用的定义名。命名对应下一层级的 `runId`，就像子智能体名称对应 `agentId`。

**类型** 为 `string`

### `State`

智能体状态。协议只传递不解读，可为任意 JSON 值，包括对象、数组、字符串和数字。

**类型** 为任意 JSON 值

### `JsonPointer`

RFC 6901 定义的 JSON Pointer。空字符串表示整个文档，否则由一系列以斜杠开头的引用标记组成，波浪号转义为 `~0`，斜杠转义为 `~1`。非空值缺少开头斜杠或波浪号后不是 0 或 1 时，均不合法。

**类型** 为匹配 `^(/([^/~]|~[01])*)*$` 的 `string`

### `AddOperation`

在指定路径插入值，见 RFC 6902 第 4.1 节。

**字段**

* `op` — `"add"`，**必填**。add 操作的判别字段。
* `path` — [`JsonPointer`](#jsonpointer)，**必填**。插入值的位置。
* `value` — 任意 JSON 值，**必填**。待插入的任意 JSON 值，包括合法的 null。

开放对象。其他成员也符合协议，不得剔除。

### `RemoveOperation`

移除指定路径的值，见 RFC 6902 第 4.2 节。

**字段**

* `op` — `"remove"`，**必填**。remove 操作的判别字段。
* `path` — [`JsonPointer`](#jsonpointer)，**必填**。要移除的目标。

开放对象。其他成员也符合协议，不得剔除。

### `ReplaceOperation`

替换指定路径的值，见 RFC 6902 第 4.3 节。

**字段**

* `op` — `"replace"`，**必填**。replace 操作的判别字段。
* `path` — [`JsonPointer`](#jsonpointer)，**必填**。要替换的目标。
* `value` — 任意 JSON 值，**必填**。替换后的值，可为任意 JSON 值，包括 null。

开放对象。其他成员也符合协议，不得剔除。

### `MoveOperation`

将 `from` 处的值移动到 `path`，见 RFC 6902 第 4.4 节。

**字段**

* `op` — `"move"`，**必填**。move 操作的判别字段。
* `from` — [`JsonPointer`](#jsonpointer)，**必填**。移动源位置。
* `path` — [`JsonPointer`](#jsonpointer)，**必填**。移动目标位置。

开放对象。其他成员也符合协议，不得剔除。

### `CopyOperation`

将 `from` 处的值复制到 `path`，见 RFC 6902 第 4.5 节。

**字段**

* `op` — `"copy"`，**必填**。copy 操作的判别字段。
* `from` — [`JsonPointer`](#jsonpointer)，**必填**。复制源位置。
* `path` — [`JsonPointer`](#jsonpointer)，**必填**。复制目标位置。

开放对象。其他成员也符合协议，不得剔除。

### `TestOperation`

断言 `path` 处的值等于 `value`，见 RFC 6902 第 4.6 节。

**字段**

* `op` — `"test"`，**必填**。test 操作的判别字段。
* `path` — [`JsonPointer`](#jsonpointer)，**必填**。要比较的目标。
* `value` — 任意 JSON 值，**必填**。目标必须等于此值。可为任意 JSON 值，包括 null。

开放对象。其他成员也符合协议，不得剔除。

### `JsonPatchOperation`

单个 RFC 6902 操作。通过 `op` 区分，必须恰好匹配一种操作结构。与协议自身的对象不同，操作是开放的。RFC 6902 第 4 节要求忽略操作未定义的成员，不得拒绝，因此带多余 `value` 的 remove 也合法。有两类关系无法通过静态模式表达，由应用补丁的一方拒绝，即 move 的 `from` 是 `path` 的真前缀（第 4.4 节），或操作的指针无法在目标文档中解析。

**成员**

* [`AddOperation`](#addoperation)
* [`RemoveOperation`](#removeoperation)
* [`ReplaceOperation`](#replaceoperation)
* [`MoveOperation`](#moveoperation)
* [`CopyOperation`](#copyoperation)
* [`TestOperation`](#testoperation)

通过 `op` 区分。

### `JsonPatch`

RFC 6902 定义的 JSON Patch 文档，由 `STATE_DELTA.delta` 和 `ACTIVITY_DELTA.patch` 引用。它是按顺序应用到目标文档的操作序列。空数组为合法空操作补丁。操作是否能实际应用，由应用补丁的一方在运行时判定，不能只看结构是否合法。

**类型** 为 [`JsonPatchOperation`](#jsonpatchoperation) 数组

### `FunctionCall`

工具调用名称和参数。

**字段**

* `name` — `string`，**必填**。被调用的工具。
* `arguments` — `string`，**必填**。以 JSON 字符串原样保存参数，不预先解析。模型可能生成无效 JSON，在协议边界丢弃会向负责处理问题的消费方掩盖错误。

封闭对象。模式拒绝未列出的成员。

### `ToolCall`

助手消息发起的调用。多个调用可以共享父消息，调用自身不带子智能体归属，继承所属消息的归属。

**字段**

* `id` — `string`，**必填**。调用标识符。回答它的工具消息以 `toolCallId` 携带该值。
* `type` — `"function"`，**必填**。协议定义的唯一调用类型。
* `function` — [`FunctionCall`](#functioncall)，**必填**。被调用的对象及参数。
* `encryptedValue` — `string`，可选。属于本调用的提供方不透明产物。
* `encryptedValueType` — `string`，可选。生产方定义的 `encryptedValue` 产物类型。消费方随值保存并回传，不作解读。
* `metadata` — [`Metadata`](#metadata)，可选。调用的附加信息。多个调用可能共享一条父消息，若将各自的元数据合并到父消息，结果就会依赖顺序，因此存储在调用本身。

封闭对象。模式拒绝未列出的成员。

### `TokenUsage`

按协议统一口径统计某一提供方和模型的词元数。各计数为总量或其具名子集，便于跨提供方相加且不重复。`inputTokens` 和 `outputTokens` 为总量，`reasoningTokens`、`cachedInputTokens` 和 `cacheWriteInputTokens` 已计入其中，`totalTokens` 是两项总量之和。字段仅含标签或数字，不含提示、生成内容、消息以及线程、运行和用户标识符。

**字段**

* `provider` — `string`，可选。处理请求的提供方。
* `model` — `string`，可选。处理请求的模型。
* `inputTokens` — `integer`（最小值 0，最大值 9007199254740991），可选。本次调用全部计费提示词元，包括缓存读取、缓存写入、音频和其他非文本输入。`cachedInputTokens` 和 `cacheWriteInputTokens` 是细分项，不重复相加。若提供方的输入总数不含缓存，生产方须先计入再报告。与时间戳一样，数值限制在 JSON 安全整数范围内，以免往返传输时静默改变。
* `outputTokens` — `integer`（最小值 0，最大值 9007199254740991），可选。全部生成词元，包括提供方单列的推理词元。`reasoningTokens` 是细分项，不重复相加。若提供方的生成总数未计入推理词元，由生产方先行加上。
* `totalTokens` — `integer`（最小值 0，最大值 9007199254740991），可选。按上述口径计算的 `inputTokens` 与 `outputTokens` 之和。生产方可自行计算，只有提供方采用同样口径时才可直接复制总数，消费方可将其视为前两项之和。
* `reasoningTokens` — `integer`（最小值 0，最大值 9007199254740991），可选。用于推理的输出词元（若提供方区分）。已包含在 `outputTokens` 内。
* `cachedInputTokens` — `integer`（最小值 0，最大值 9007199254740991），可选。从提供方缓存读取的输入词元。已包含在 `inputTokens` 内，与 `cacheWriteInputTokens` 互不重叠。
* `cacheWriteInputTokens` — `integer`（最小值 0，最大值 9007199254740991），可选。本次调用写入提供方缓存的输入词元（若提供方区分）。已包含在 `inputTokens` 内，与 `cachedInputTokens` 互不重叠。缓存读写价格不同，消费方计算成本时需要单独的写入计数。

封闭对象。模式拒绝未列出的成员。

### `ReasoningEncryptedValueSubtype`

指明 `REASONING_ENCRYPTED_VALUE` 属于消息还是工具调用。

**允许值**

`tool-call` · `message`

### `SubagentInfo`

描述父智能体可调用的子智能体。

**字段**

* `name` — `string`，**必填**。子智能体的唯一名称或标识符。
* `description` — `string`，可选。子智能体专长，供客户端构建智能体选择界面。

封闭对象。模式拒绝未列出的成员。

### `IdentityCapabilities`

智能体基本元数据，适用于发现界面、智能体市场和调试。需要客户端展示智能体信息，或让用户从多个智能体中选择时，可设置这些字段。

**字段**

* `name` — `string`，可选。界面和智能体选择器中显示的易读名称。
* `type` — `string`，可选。驱动智能体的框架或平台，如 langgraph、mastra、crewai。
* `description` — `string`，可选。智能体的作用，帮助用户和路由逻辑判断何时使用。
* `version` — `string`，可选。智能体语义版本，如 1.2.0，用于兼容性检查。
* `provider` — `string`，可选。维护智能体的组织或团队。
* `documentationUrl` — `string`，可选。智能体文档或主页的 URL。
* `metadata` — [`Metadata`](#metadata)，可选。集成专用身份信息的任意键值对。

封闭对象。模式拒绝未列出的成员。

### `TransportCapabilities`

声明智能体支持的传输机制，供客户端选择连接策略。仅对实际支持的传输设为 true，其余省略或设为 false。

**字段**

* `streaming` — `boolean`，可选。通过 SSE 流式响应时设为 true。多数智能体启用此项。
* `websocket` — `boolean`，可选。接受持久 WebSocket 连接时设为 true。
* `httpBinary` — `boolean`，可选。支持 AG-UI 二进制协议（HTTP 上的 protobuf）时设为 true。
* `pushNotifications` — `boolean`，可选。可在运行结束后通过 webhook 发送异步更新时设为 true。
* `resumable` — `boolean`，可选。支持通过序号恢复中断的流时设为 true。

封闭对象。模式拒绝未列出的成员。

### `ToolsCapabilities`

工具调用能力。区分智能体自身在 `items` 中提供的工具与客户端运行时通过 `RunAgentInput.tools` 提供的工具。智能体可调用函数、搜索网页或执行代码等操作时启用。

**字段**

* `supported` — `boolean`，可选。能调用工具时设为 true。设为 false 明确禁用工具调用，即使 `items` 非空也一样。
* `items` — 数组，元素为 [`Tool`](#tool)，可选。智能体自己提供的工具，含完整 JSON Schema 定义。与客户端在 `RunAgentInput.tools` 中提供的工具分开。
* `parallelCalls` — `boolean`，可选。能在同一步骤内并行调用多个工具时设为 true。
* `clientProvided` — `boolean`，可选。接受并使用客户端运行时提供的工具时设为 true。

封闭对象。模式拒绝未列出的成员。

### `OutputCapabilities`

输出格式支持。智能体能按 JSON 模式返回响应时启用 `structuredOutput`，便于程序处理。

**字段**

* `structuredOutput` — `boolean`，可选。能生成符合指定模式的结构化 JSON 输出时设为 true。
* `supportedMimeTypes` — 数组，元素为 `string`，可选。智能体能生成的 MIME 类型，如 `["text/plain", "application/json"]`。仅生成纯文本时可省略。

封闭对象。模式拒绝未列出的成员。

### `StateCapabilities`

状态和记忆管理能力，向客户端说明智能体如何处理共享状态及会话上下文是否跨运行保留。

**字段**

* `snapshots` — `boolean`，可选。发送 `STATE_SNAPSHOT` 事件（整体替换状态）时设为 true。
* `deltas` — `boolean`，可选。发送 `STATE_DELTA` 事件（通过 JSON Patch 增量更新）时设为 true。
* `memory` — `boolean`，可选。具备超出当前线程的长期记忆时设为 true，如向量存储、知识库或跨会话回忆。
* `persistentState` — `boolean`，可选。同一线程内多次运行之间保留状态时设为 true。设为 false 时每次运行都重置状态。

封闭对象。模式拒绝未列出的成员。

### `MultiAgentCapabilities`

多智能体协调能力。智能体能够编排工作或转交给其他智能体时启用。

**字段**

* `supported` — `boolean`，可选。参与任何形式的多智能体协调时设为 true。
* `delegation` — `boolean`，可选。可保留控制权并把子任务委派给其他智能体时设为 true。
* `handoffs` — `boolean`，可选。可将整个会话移交给其他智能体时设为 true。
* `subagents` — 数组，元素为 [`SubagentInfo`](#subagentinfo)，可选。可调用的子智能体列表，供客户端构建智能体选择界面。

封闭对象。模式拒绝未列出的成员。

### `ReasoningCapabilities`

推理和思考能力。智能体对外提供内部思考过程（如思维链、延长思考）时启用。

**字段**

* `supported` — `boolean`，可选。生成客户端可见的推理或思考词元时设为 true。
* `streaming` — `boolean`，可选。逐步流式发送推理词元时设为 true，一次性返回时不启用。
* `encrypted` — `boolean`，可选。推理内容加密时设为 true（零数据保留模式）。客户端收到的是不透明的 `encryptedValue` 字段，无法读取内容。

封闭对象。模式拒绝未列出的成员。

### `MultimodalInputCapabilities`

智能体接受的输入模态。客户端据此显示或隐藏文件上传按钮、录音控件、图片选择器等。

**字段**

* `image` — `boolean`，可选。可处理图片输入（如截图、照片）时设为 true。
* `audio` — `boolean`，可选。可处理音频输入（语音、录音）时设为 true。
* `video` — `boolean`，可选。可处理视频输入时设为 true。
* `pdf` — `boolean`，可选。可处理 PDF 文档时设为 true。
* `file` — `boolean`，可选。可处理图片、音频、视频和文档部分未覆盖的任意上传文件时设为 true。此能力不规定文件的传递方式，来源可以是内联、URL 或提供方句柄。

封闭对象。模式拒绝未列出的成员。

### `MultimodalOutputCapabilities`

智能体可输出的模态，供客户端预判响应中的富媒体内容。

**字段**

* `image` — `boolean`，可选。可在响应中生成图片时设为 true。
* `audio` — `boolean`，可选。可生成音频输出（语音合成、音频文件）时设为 true。

封闭对象。模式拒绝未列出的成员。

### `MultimodalCapabilities`

多模态输入与输出支持。按输入、输出两个子对象组织，客户端可分别查询接受和生成的内容。

**字段**

* `input` — [`MultimodalInputCapabilities`](#multimodalinputcapabilities)，可选。可接受的输入模态（图片、音频、视频、PDF、文件）。
* `output` — [`MultimodalOutputCapabilities`](#multimodaloutputcapabilities)，可选。可生成的输出模态（图片、音频）。

封闭对象。模式拒绝未列出的成员。

### `ExecutionCapabilities`

执行控制和限制。客户端据此预估一次运行的时长与步骤数。

**字段**

* `codeExecution` — `boolean`，可选。运行期间能执行 Python、JavaScript 等代码时设为 true。
* `sandboxed` — `boolean`，可选。代码在沙箱或隔离环境中执行时设为 true。仅当 `codeExecution` 为 true 时有意义。
* `maxIterations` — `integer`（最小值 0，最大值 9007199254740991），可选。每次运行最多执行的工具调用或推理迭代次数，有助于客户端显示进度或预估超时。
* `maxExecutionTime` — `integer`（最小值 0，最大值 9007199254740991），可选。运行超时前允许经过的最长实际时间，单位为毫秒。

封闭对象。模式拒绝未列出的成员。

### `HumanInTheLoopCapabilities`

人工参与支持。智能体可以暂停执行，请求人类输入、批准或反馈后再继续时启用。

**字段**

* `supported` — `boolean`，可选。支持任何形式的人工参与时设为 true。
* `approvals` — `boolean`，可选。能够在发送邮件、删除数据等敏感操作前暂停并请求明确批准时设为 true。
* `interventions` — `boolean`，可选。允许人在执行过程中干预并修改计划时设为 true。
* `feedback` — `boolean`，可选。能利用用户反馈（点赞、点踩、纠正）改善当前会话内行为时设为 true。
* `interrupts` — `boolean`，可选。支持 AG-UI 中断协议时设为 true，即以携带中断结果的 `RUN_FINISHED` 结束运行，再通过 `RunAgentInput.resume` 接收回答。
* `approveWithEdits` — `boolean`，可选。工具调用中断支持在恢复载荷中传递 `editedArgs` 时设为 true。仅当 `interrupts` 为 true 时有意义。

封闭对象。模式拒绝未列出的成员。

### `AgentCapabilities`

智能体当前能力的分类快照，各项都有类型。所有字段均可选，智能体只声明所支持的内容。省略字段表示该能力未声明、情况未知，不能推断为不支持。标准分类无法涵盖的集成特有能力可放入 `custom`。

**字段**

* `identity` — [`IdentityCapabilities`](#identitycapabilities)，可选。智能体身份和元数据。
* `transport` — [`TransportCapabilities`](#transportcapabilities)，可选。支持的传输机制（SSE、WebSocket、二进制等）。
* `tools` — [`ToolsCapabilities`](#toolscapabilities)，可选。智能体提供的工具及调用配置。
* `output` — [`OutputCapabilities`](#outputcapabilities)，可选。输出格式支持（结构化输出、MIME 类型）。
* `state` — [`StateCapabilities`](#statecapabilities)，可选。状态与记忆管理（快照、增量、持久化）。
* `multiAgent` — [`MultiAgentCapabilities`](#multiagentcapabilities)，可选。多智能体协调（委派、移交、子智能体）。
* `reasoning` — [`ReasoningCapabilities`](#reasoningcapabilities)，可选。推理与思考支持（思维链、加密思考）。
* `multimodal` — [`MultimodalCapabilities`](#multimodalcapabilities)，可选。多模态输入与输出支持（图像、音频、视频、文件）。
* `execution` — [`ExecutionCapabilities`](#executioncapabilities)，可选。执行控制与限制（代码执行、超时、迭代次数上限）。
* `humanInTheLoop` — [`HumanInTheLoopCapabilities`](#humanintheloopcapabilities)，可选。人工参与支持（批准、干预、反馈）。
* `custom` — `object`，键开放，可选。标准分类未包含的集成特有能力。允许任意键和任意 JSON 值，因为标准分类无法预见集成可能声明的所有内容。

封闭对象。模式拒绝未列出的成员。

## 混入类型

这些共享字段集会展开到每个组合它们的定义中。
模式为其单独命名，以便只需维护一份说明。
线上对象不会仅由混入类型构成。

### `Attributable`

组合到可归属子智能体的所有对象中，包括描述内容或进度的事件、消息类型和每个中断。运行级事件不包含它，因为 `RUN_STARTED`、`RUN_FINISHED` 和 `RUN_ERROR` 描述运行本身，`MESSAGES_SNAPSHOT` 覆盖整个会话，都不属于单个子智能体。工具调用也不包含它，直接继承所属消息的归属。

**字段**

* `subagentRunId` — [`SubagentRunId`](#subagentrunid)，可选。所属子智能体调用。缺省表示父智能体直接产生。

### `BaseEvent`

各种事件共有的字段。各事件定义通过组合引入这些字段，无须重复，因此此处修改会同步作用于所有事件。

**字段**

* `type` — [`EventType`](#eventtype)，**必填**。事件类型。每个事件定义都将它限定为唯一值。
* `timestamp` — `integer`（最小值 -9007199254740991，最大值 9007199254740991），可选。事件创建时间。限制在 JSON 数字可无损往返的范围内，只使用整数，确保双方读取的值一致。规范历来未规定单位，因此这里不作限制。实际设置此值的 SDK 均使用自 Unix 纪元起的毫秒数，其他单位即使通过校验也会导致消费方误读。协议不用该值参与计算。
* `rawEvent` — 任意 JSON 值，排除 `null`，可选。转换前的提供方原生事件。原样保留，供调试及需要协议未建模细节的消费方使用。可为任意 JSON 值。
* `metadata` — [`Metadata`](#metadata)，可选。附加到本事件的额外信息。

### `BaseMessage`

开发者、系统、助手和用户消息共有的字段。这里有意排除内容字段，因为用户消息内容可以是数组，其他几类则是字符串。组合取交集，不会覆盖，若基础类型将内容限制为字符串，数组内容就会无效。工具、活动和推理消息不带名称，因此不组合此类型。

**字段**

* `subagentRunId` — [`SubagentRunId`](#subagentrunid)，可选。所属子智能体调用。缺省表示父智能体直接产生。
* `id` — `string`，**必填**。在会话内标识消息。
* `role` — `string`，**必填**。发送者角色。每个消息定义将其限定为唯一值。
* `name` — `string`，可选。发送者可选显示名。
* `encryptedValue` — `string`，可选。属于本消息的提供方不透明产物，由消费方保存并在后续轮次回传。
* `encryptedValueType` — `string`，可选。生产方定义的 `encryptedValue` 产物类型。消费方随值保存并回传，不作解读。
* `metadata` — [`Metadata`](#metadata)，可选。本消息的附加信息。


本文档由开发者文档平台 [Mintlify](https://mintlify.com) 构建并托管。