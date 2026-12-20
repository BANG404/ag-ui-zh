# HTTP + 服务器发送事件（SSE）

> 默认绑定，POST 携带运行输入，text/event-stream 承载运行 — 草案

> [!WARNING]
>
> **草案。** 这是 AG-UI 下一版本（1.1）的工作草案，内容仍可能变化，目前尚无 SDK 实现。当前正式版为 [1.0](https://docs.ag-ui.com/spec/1.0.md)，草案的变化见[主要变更](https://docs.ag-ui.com/spec/draft/changelog.md)。

应用通过 POST 向智能体端点发送运行输入，响应为承载运行的[服务器发送事件](https://html.spec.whatwg.org/multipage/server-sent-events.html)流。这是默认绑定。

## 请求

* 客户端向智能体端点发送 `POST`。请求体是单个 UTF-8 编码的 [`RunAgentInput`](https://docs.ag-ui.com/spec/draft/basic/run-input) JSON 对象，使用 `Content-Type: application/json`。
* 客户端发送 `Accept: text/event-stream`，若也能处理 protobuf 绑定，可加上 [protobuf 媒体类型](https://docs.ag-ui.com/spec/draft/basic/transports/http-protobuf.md)。

## 响应

* 运行启动后返回 `200`，并设置 `Content-Type: text/event-stream`。
* 每个 SSE 事件的 `data` 载荷恰好是一个完整的协议事件 JSON 对象，不能包含多个事件或片段。多行 `data:` 字段按 SSE 规范拼接。
* 生产方必须使用 LF（`\n`）行尾分帧。SSE 语法也允许 CR 和 CRLF，但此绑定固定使用所有消费方均能解析的形式。消费方可额外支持完整语法。
* 消费方必须忽略 `data` 以外的 SSE 字段（`event:`、`id:`、`retry:`），并允许 SSE 注释行（`: keep-alive`）。生产方可按任意频率发送注释。
* 生产方在最后一次运行的终止事件后关闭响应体。一次 POST 只含一个请求，但若先回放线程历史再执行请求，响应可包含[多次运行](https://docs.ag-ui.com/spec/draft/events/lifecycle.md#several-runs-on-one-stream)。根据[绑定约定](https://docs.ag-ui.com/spec/draft/basic/transports.md#the-binding-contract)，这些回放无需额外输入。

## 错误

* 运行前因 JSON 格式错误、校验失败或认证被拒等原因拒绝输入时，返回 HTTP 错误状态，不产生事件流，运行未启动。
* 开流后发生故障，通过流内的 `RUN_ERROR` 报告。HTTP 状态已发出，无法更改。消费方不得仅凭 `200` 判定成功。
* 未收到终止事件就断开连接，属于[运行被截断](https://docs.ag-ui.com/spec/draft/basic/transports.md#truncation)。

## 不支持断点续传

此绑定不使用 SSE 的 `Last-Event-ID` 机制，无法重新进入中断的流。重试会启动具有新 `runId` 的新运行，输入携带消费方保留的信息。

## 示例

```
POST /agent HTTP/1.1
Content-Type: application/json
Accept: text/event-stream

{"threadId":"thr-1","runId":"run-1","messages":[…]}

HTTP/1.1 200 OK
Content-Type: text/event-stream

data: {"type":"RUN_STARTED","threadId":"thr-1","runId":"run-1"}

data: {"type":"TEXT_MESSAGE_START","messageId":"msg-1","role":"assistant"}

data: {"type":"TEXT_MESSAGE_CONTENT","messageId":"msg-1","delta":"Hello."}

data: {"type":"TEXT_MESSAGE_END","messageId":"msg-1"}

data: {"type":"RUN_FINISHED","threadId":"thr-1","runId":"run-1"}
```


本文档由开发者文档平台 [Mintlify](https://mintlify.com) 构建并托管。