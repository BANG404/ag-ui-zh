# 元数据

> 为事件、消息和工具调用附加信息

元数据是协议正式支持的附加信息机制。令牌用量、追踪 ID、结束原因等任何需要随对话携带的信息都可以放在这里。

过去，生产方会把未声明的属性挂在事件上，寄希望于消费方原样传递。1.0 版取消了向订阅者传递未知属性的行为，改用已声明、有类型且消费方必须传递的元数据。

## 存放位置

以下四处均可选用。

| 携带 `metadata` 的对象 | 说明 |
| - | - |
| 每个事件 | 在基础事件上统一声明，所有事件类型都有该字段 |
| 每条消息 | 覆盖 developer、system、assistant、user、tool、activity、reasoning 七种角色 |
| 每次工具调用 | 工具调用不属于消息，见[工具调用](#tool-calls) |
| 每个恢复条目 | 属于请求字段，不会合并其他数据，见[恢复条目](#resume-entries) |

## 结构

该对象**允许自定义键**。键值可以是任意 JSON 值，包括 `null`。内容不受预定义模式约束。

```typescript theme={null}
{
  type: EventType.TEXT_MESSAGE_END,
  messageId: "msg_123",
  metadata: {
    "ag-ui": { usage: { input: 1200, output: 340 } },
    finishReason: "stop",
    traceId: "abc-123",
    retries: 0,
    labels: ["experimental"]
  }
}
```

对象本身**只能省略或为对象，不能是 `null`**。空对象有效，表示没有要补充的内容，等同于省略。

> [!NOTE]
>
> 生产方永远不会发送 `"metadata": null`。所有官方 SDK
> 都会从 JSON 中完全省略没有值的可选字段。TypeScript 客户端
> 会强制执行此规则，拒绝值为 `null` 的元数据对象。与某些旧版
> 可选字段不同，元数据无需兼容历史生产方。请注意
> 这里的区别。如果**某个键的值**为 `null`，它就是有意义的数据，始终
> 予以保留。只有用 `null` 代表整个对象才无效。

## 保留键

`ag-ui` 键由 AG-UI 保留，其余键均可自由使用。

运行时不会拒绝写入 `ag-ui`，否则会违反允许自定义键的规则。但请避免使用该键，因为 AG-UI 将来可能在其中写入自己的值。

## 合并到消息

消息由一系列事件组装而成，有些重要数据直到最后才会确定。例如提供商只有完成生成后才知道令牌用量。因此消费方在依次接收事件时，会**将各事件的元数据合并到它所构建的消息中**。

此处指 TypeScript 客户端等从流中组装消息的客户端。.NET 客户端不组装 AG-UI 消息，详见下文 SDK 说明。

合并按键进行，最后一次写入优先。

```typescript theme={null}
// TEXT_MESSAGE_START    metadata: { source: "openai", stage: "start" }
// TEXT_MESSAGE_CONTENT  metadata: { stage: "content" }
// TEXT_MESSAGE_END      metadata: { stage: "end", usage: { output: 340 } }

message.metadata
// { source: "openai", stage: "end", usage: { output: 340 } }
```

`source` 保留下来，因为后续没有再次设置它。`stage` 取最后写入的值。`usage` 到最后才出现，这正是该机制的用意。

### 整体替换值

合并不会递归进行。当键值是数组或对象时，整体替换。

```typescript theme={null}
// earlier: { tags: ["a", "b", "c"] }
// later:   { tags: ["z"] }
// result:  { tags: ["z"] }        not ["a", "b", "c", "z"]
```

`ag-ui` 下也遵循此规则。若要为嵌套结构添加内容，请发送完整的新值。

### 不参与合并的情况

不构建消息的事件所携带的元数据只留在该事件上，不会进入任何消息。

* `RUN_STARTED`, `RUN_FINISHED`, `RUN_ERROR`
* `STEP_STARTED`, `STEP_FINISHED`
* `STATE_SNAPSHOT`, `STATE_DELTA`
* `RAW`, `CUSTOM`
* `REASONING_START`, `REASONING_END`, `REASONING_ENCRYPTED_VALUE`

`MESSAGES_SNAPSHOT` 是一种特殊情况。其中的消息抵达时已携带各自的元数据，因此事件本身的元数据不会合并到其中任何一条消息。

> [!TIP]
>
> 将整次运行的汇总信息放在 `RUN_FINISHED` 上完全可行，而且通常很合适。请直接从事件中
> 读取，消息中不会自动出现这些信息。若希望将其附在
> 特定消息上，应通过该消息的 `*_END` 事件发送。

## 工具调用

工具调用事件 `TOOL_CALL_START`、`TOOL_CALL_ARGS` 和 `TOOL_CALL_END` 的元数据合并到**工具调用**本身，所属的助手消息不会收到这些元数据。

```typescript theme={null}
assistantMessage.toolCalls[0].metadata
// { provider: "anthropic", latencyMs: 84 }
```

多个工具调用可以共用同一条父级助手消息。若将元数据都并入父消息，结果就会取决于各调用交错的先后次序，而流转换允许改变这个次序。每次工具调用独立保存元数据，避免了共享合并目标，无论如何处理流，结果都一致。

`TOOL_CALL_RESULT` 会创建工具消息，因此与其他构建消息的事件一样，其元数据合并到所创建的消息中。

## 恢复条目

`RunAgentInput.resume` 中的每个条目都携带独立的元数据。运行以中断结束后，客户端通过这些条目逐一回应中断。元数据存放响应的封装信息，例如证明人工决策未遭篡改的签名或路由键。智能体请求的答案应放在 `payload` 中。

恢复条目是请求字段，无需从流中组装，因此**没有合并语义**，任何数据都不会累积进去。完整恢复契约见[中断](https://docs.ag-ui.com/concepts/interrupts.md#resuming-a-run)。

## 传输方式

SSE 携带的 JSON 也是所有 SDK 读写的格式。在 JSON 中，元数据是普通对象，空值、数组、嵌套对象、字符串和数字都能在往返传输中完整保留。

二进制 protobuf 格式用 `google.protobuf.Struct` 承载元数据，其值类型明确支持空值，因此键下的 `null` 可以原样保留，缺失对象和空对象也能区分。该格式有两点限制，均适用于元数据以外的其他数据。

* **部分事件没有 protobuf 表示。** 线格式只覆盖部分事件类型。工具结果、活动、推理和已弃用的思考事件均没有对应的 protobuf 消息，无论是否含元数据，都无法使用这种传输方式。.NET 编码器直接拒绝，TypeScript 编码器则生成空载荷，解码时被拒绝。两种情况都无法送达，请勿依赖二进制传输发送这些事件。
* **数字采用 IEEE-754 双精度格式。** `google.protobuf.Value` 把所有数字表示为双精度浮点数，因此超过 2^53 的整数往返传输时会损失精度。这是格式本身的特性，同样适用于 `state` 和其他动态载荷。

不同编码器不保证逐字节输出一致。`Struct` 属于 `map<string, Value>`，而 protobuf 映射条目没有规范顺序。协议保证双方解码得到相同的值。实际上，跨语言测试套件断言 TypeScript 和 .NET 编码器对每个测试样例输出完全一致的字节，但请勿依赖这一点。

## SDK 参考

> [!NOTE]
>
> 所有 SDK 的元数据都允许自定义键，类型设计因此有意保持宽松。
> 请自行确保内容可序列化为 JSON。函数
> 或 `bigint` 可以通过类型检查，但编码时会失败。

**TypeScript** 在事件、消息、工具调用和恢复条目上使用 `metadata?: Record<string, any>`。若需自行组装消息，`@ag-ui/core` 导出了 `mergeMetadata(existing, incoming)` 和表示保留键的 `AGUI_METADATA_KEY`。

**Python** 使用 `metadata: Optional[Dict[str, Any]]`。基础模型在所有序列化路径中都会省略未设置的可选字段，因此缺失的对象会被省略，无需指定 `exclude_none=True`，也不会输出 `null`。`ag_ui.core` 导出 `Metadata` 和 `AGUI_METADATA_KEY`。

**.NET** 在 `BaseEvent`、`AGUIMessage`、`AGUIToolCall` 和 `AGUIResume` 上使用 `JsonElement? Metadata`，以 `AGUIMetadata.ReservedKey` 表示保留键。

这是一个**传输层字段**。JSON 和 protobuf 均可在往返传输中完整保留它。服务器读取 `RunAgentInput` 或客户端解码事件流时都能取得完整字段，`AGUIMessage.Metadata` 也会在 `MESSAGES_SNAPSHOT` 内的消息上携带它。设计上它不会出现在 `Microsoft.Extensions.AI` 的 `ChatMessage` 上，与 `encryptedValue` 和 `AGUIToolMessage.Error` 的现有行为一致。

若通过 `AGUIChatClient` 消费事件流，请注意 `EventStreamConverter` 不会为 `TEXT_MESSAGE_START`、`TEXT_MESSAGE_END`、`TOOL_CALL_START` 或 `TOOL_CALL_ARGS` 发出 `ChatResponseUpdate`。因此，这些事件上的元数据，包括按前文建议放在 `TEXT_MESSAGE_END` 上的用量，也不会到达 `RawRepresentation`。请从原始事件流中读取，别依赖高级聊天客户端。

## 压缩

TypeScript 客户端的 `compactEvents` 将连续流式事件压缩成较少的事件以便存储或重放，并刻意调整顺序，使每条流的事件聚在一起。

元数据本身没有引入新的顺序依赖。每个合并目标都独立，每条消息和每次工具调用都有自己的元数据，后者不会并入可能共用的父消息。因此，合并到同一目标的两个事件之间的相对顺序始终不变。

不过，压缩重排通常无法保证语义不变，这一点早于元数据机制就已存在。打断某条流的事件会在该流之后发出，因此消息传输中途到达的 `MESSAGES_SNAPSHOT` 会在重放时排到该消息的事件之后，覆盖其产生的内容，包括追加的正文和合并的元数据。如果依赖完全等价的重放，请避免在尚未结束的流中穿插快照。


本文档使用开发者文档平台 [Mintlify](https://mintlify.com) 构建并托管。