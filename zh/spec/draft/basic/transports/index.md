# 传输

> 传输承载 AG-UI 的必要条件及标准绑定 — 草案

> [!WARNING]
>
> **草案。** 这是 AG-UI 下一版本（1.1）的工作草案，内容仍可能变化，目前尚无 SDK 实现。当前正式版为 [1.0](https://docs.ag-ui.com/spec/1.0.md)，草案的变化见[主要变更](https://docs.ag-ui.com/spec/draft/changelog.md)。

所有传输方式的协议语义一致。传输是**绑定**，负责规定[运行输入](https://docs.ag-ui.com/spec/draft/basic/run-input.md)如何送达、事件如何分帧编码以及流如何终止或失败。事件含义、[事件模式](https://docs.ag-ui.com/spec/draft/basic/patterns.md)和[处理模型](https://docs.ag-ui.com/spec/draft/basic/processing.md)对所有绑定都相同。

## 绑定约定

绑定必须提供以下能力。

* **按序完整交付**运行中的事件，保持生产方的发送顺序。协议以到达顺序为准。可能乱序或丢失事件的传输必须先加一层恢复顺序和完整性，才能承载 AG-UI。
* **在任何事件前交付发起交互的 `RunAgentInput`**。回放线程时流中可有[更多运行](https://docs.ag-ui.com/spec/draft/events/lifecycle.md#several-runs-on-one-stream)，它们仅重述历史，无需再传输入。每个 `RUN_STARTED` 可回显自己的 `input`。
* **明确的终止信号**，让消费方能区分正常关闭与截断。终止事件后流正常结束表示运行关闭，未收到终止事件就断开连接表示截断。
* **拒绝输入的错误路径**。结构无效的 `RunAgentInput` 在 `RUN_STARTED` 前通过流外机制拒绝。

认证和授权由绑定及应用负责。AG-UI 不定义凭据，绑定沿用通道自身机制，如 HTTP 认证、当前进程身份或无认证。

## 标准绑定

1. [HTTP + 服务器发送事件](https://docs.ag-ui.com/spec/draft/basic/transports/http-sse.md) 使用 HTTP POST 提交运行输入，通过 SSE 帧流返回 JSON 事件。
2. [HTTP + Protobuf](https://docs.ag-ui.com/spec/draft/basic/transports/http-protobuf.md) 使用相同 POST 请求，经协商后返回带长度前缀的二进制 protobuf 帧。

两种绑定的请求相同，仅响应编码不同，通过内容协商选择。HTTP 实现必须支持 SSE 绑定，protobuf 绑定可选。

## 截断

流结束而未收到终止事件时，消费方看到的是被截断的运行。生产方可能仍在继续，但该消费方不会再看到剩余部分。被截断的运行没有结果。消费方不得合成 `RUN_FINISHED` 或报告成功。中断前已交付的内容仍有效。是否以及如何呈现截断由消费方决定，可保留未决状态或生成失败通知。重试将使用新 `runId` 启动新运行。

## 自定义传输

实现可用 WebSocket、消息总线、进程内管道等其他通道承载 AG-UI。自定义传输必须保留事件模型、事件模式和处理规则，并满足上述绑定约定。为方便互操作，应记录分帧方式、输入交付方式、终止信号和错误信号。

承载 JSON 的自定义传输应沿用 SSE 的分帧方式，每帧一个事件对象，无需新增信封。SSE 的分帧方式就是协议的 JSON 分帧方式，只有 HTTP 机制才是 HTTP 专有的。


本文档由开发者文档平台 [Mintlify](https://mintlify.com) 构建并托管。