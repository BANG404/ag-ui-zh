# HTTP + Protobuf

> 二进制绑定，使用相同的 POST 请求，返回带长度前缀的 protobuf 帧流 — 草案

> [!WARNING]
>
> **草案。** 这是 AG-UI 下一版本（1.1）的工作草案，内容仍可能变化，目前尚无 SDK 实现。当前正式版为 [1.0](https://docs.ag-ui.com/spec/1.0.md)，草案的变化见[主要变更](https://docs.ag-ui.com/spec/draft/changelog.md)。

二进制绑定适合希望压缩线上数据的消费方。请求与 [SSE 绑定](https://docs.ag-ui.com/spec/draft/basic/transports/http-sse.md)完全相同，通过 JSON POST 发送运行输入，只有响应不同。

## 协商

* 客户端在 `Accept` 中列出 `text/event-stream` 和 `application/vnd.ag-ui.event+proto` 即表示接受此绑定。通配符（`*/*`、`application/*`）也算接受。不能处理 protobuf 的客户端必须明确列出可接受的类型，不能使用通配符或仅降低权重，因为两种媒体类型之间的相对质量值不会参与判断。
* 支持此绑定的生产方在客户端 `Accept` 以正质量值接受该类型时应使用它响应，否则必须返回 SSE。不支持的生产方会忽略该媒体类型，因此客户端必须始终能接收 SSE。
* 响应的 `Content-Type` 必须恰为 `application/vnd.ag-ui.event+proto`，消费方据此选择解析器。

## 分帧

响应体由连续帧组成，每帧对应一个协议事件。

* 每帧以 4 字节长度头开始，采用大端无符号 32 位整数，随后是长度恰好相符的单个编码事件。
* 帧之间没有分隔符。消费方必须支持一个帧跨多个传输块，以及一个块内有多个帧。
* 响应体在帧中途结束即为[运行被截断](https://docs.ag-ui.com/spec/draft/basic/transports.md#truncation)。

## 线上模式

protobuf 消息定义与 SDK 从同一份 [JSON Schema](https://docs.ag-ui.com/spec/draft/schema-files.md) 生成，线上模式不构成另一套权威定义。跨实现一致性属于合规要求。标准事件样本集固定编码字节，所有官方编码器必须逐字节复现。保证仅限该样本集，因为两个编码器对*语义*相同的开放 JSON 对象可能采用不同键顺序，protobuf 映射编码会体现该差异。

在二进制编码允许的范围内，语义尽可能与 SSE 绑定一致。

* 帧解码出的事件与 SSE 解析出的事件经过同一[处理流水线](https://docs.ag-ui.com/spec/draft/basic/processing.md)，先运行中间件，再执行规则。
* 线上模式以开放载荷承载的 `RUN_FINISHED.outcome`、元数据、状态和 `rawEvent` 经解码完整进入流水线。未知结果与 SSE 一样由规则执行阶段警告并剔除，绑定不得在解码时拒绝。
* 其余内容受二进制格式限制。比当前线上模式更新的*字段*由 protobuf 解码器静默跳过，只有 JSON 完整体现剔除并警告的行为。模式未建模的合法开放成员也受限，例如 JSON 必须保留的 JSON Patch 扩展成员会丢失。若是更新的*事件*信封分支，则无类型字符串可以转交，绑定须警告并丢弃帧，在传输层给出与规则执行阶段一致的结论。
* 帧字节无法解码成消息属于传输格式错误，必须终止流。若只是响应体在帧中途结束，则属于[运行被截断](https://docs.ag-ui.com/spec/draft/basic/transports.md#truncation)。

## 错误

与 [SSE 绑定](https://docs.ag-ui.com/spec/draft/basic/transports/http-sse.md#errors)一致。开流前的拒绝通过 HTTP 错误状态返回，流内故障通过普通帧承载的 `RUN_ERROR` 报告。


本文档由开发者文档平台 [Mintlify](https://mintlify.com) 构建并托管。