# 流式消息

> 开启、追加、关闭的规则及分块表示 — 草案

> [!WARNING]
>
> **草案。** 这是 AG-UI 下一版本（1.1）的工作草案，内容仍可能变化，目前尚无 SDK 实现。当前正式版为 [1.0](https://docs.ag-ui.com/spec/1.0.md)，草案的变化见[主要变更](https://docs.ag-ui.com/spec/draft/changelog.md)。

文本消息、工具调用和推理消息都逐段传输长值。三者共用一种模式，有两种写法，即显式的**开启、追加、关闭**三阶段，以及让生产方免于缓冲的紧凑**分块**形式。本页定义通用规则，[文本消息](https://docs.ag-ui.com/spec/draft/events/text-messages.md)、[工具调用](https://docs.ag-ui.com/spec/draft/events/tool-calls.md)和[推理](https://docs.ag-ui.com/spec/draft/events/reasoning.md)各页补充专属规则。

## 开启、追加和关闭

流式条目由 `*_START` 开启，追加零个或多个内容事件后由 `*_END` 关闭。各事件按条目标识符匹配，消息使用 `messageId`，工具调用使用 `toolCallId`。

* 生产方不得用已开启的标识符再开启条目。
* 生产方不得为未开启的标识符发送内容或结束事件。
* 生产方开启的每个条目都必须在运行结束前关闭。

开启事件携带描述条目的字段，内容事件只携带标识符和 `delta`。增量按到达顺序拼接成条目值。

```mermaid theme={null}
sequenceDiagram
    participant Producer
    participant Consumer

    Producer->>Consumer: TEXT_MESSAGE_START (messageId: "msg-1")
    Producer->>Consumer: TEXT_MESSAGE_CONTENT (delta: "Hello, ")
    Producer->>Consumer: TEXT_MESSAGE_CONTENT (delta: "world.")
    Producer->>Consumer: TEXT_MESSAGE_END (messageId: "msg-1")
```

## 交错

消息、工具调用、推理消息和步骤相互独立。只要各自遵守开闭规则，生产方可以任意交错，例如在消息传输期间开启工具调用。

独立事件（`STATE_SNAPSHOT`、`STATE_DELTA`、`MESSAGES_SNAPSHOT`、`ACTIVITY_SNAPSHOT`、`ACTIVITY_DELTA`、`CUSTOM`、`RAW`、`REASONING_ENCRYPTED_VALUE`）自身不开启或关闭条目，可在运行期间随时出现。分块形式下，其中一些事件到达即表示简写不能继续，会终止当前分块流，见[关闭分块流](#closing-a-chunk-stream)。

## 分块形式

`TEXT_MESSAGE_CHUNK`、`TOOL_CALL_CHUNK` 和 `REASONING_MESSAGE_CHUNK` 是三阶段的简写。消费方必须在校验和交给应用代码之前将其展开为开始、内容、结束事件，展开后适用全部三阶段规则。与规则执行和中间件的顺序见[处理模型](https://docs.ag-ui.com/spec/draft/basic/processing.md)。所有路径都按分块事件自身判断，最先遇到格式错误分块的阶段必须拒绝，不得修复。

```mermaid theme={null}
sequenceDiagram
    participant Producer
    participant Expansion
    participant Consumer

    Producer->>Expansion: TOOL_CALL_CHUNK (toolCallId, toolCallName, delta)
    Expansion->>Consumer: TOOL_CALL_START
    Expansion->>Consumer: TOOL_CALL_ARGS
    Producer->>Expansion: TOOL_CALL_CHUNK (delta)
    Expansion->>Consumer: TOOL_CALL_ARGS
    Producer->>Expansion: RUN_FINISHED
    Expansion->>Consumer: TOOL_CALL_END
    Expansion->>Consumer: RUN_FINISHED
```

同一条目不能混用两种写法。分块开启的条目以分块形式继续和结束，`*_END` 由消费方合成，不在线上发送。由 `*_START` 开启的条目必须显式继续和关闭。显式事件即便使用当前分块流的标识符也会终止简写，详见[关闭分块流](#closing-a-chunk-stream)。之后按三阶段规则判断，混用会构成生产方不得发送的错误序列。

### 首块

首块携带开启条目所需信息，后续块可省略这些字段，继续当前条目。

* 消息的首个 `TEXT_MESSAGE_CHUNK` 必须包含 `messageId`。`role` 可选，与 `TEXT_MESSAGE_START` 一样默认为 `assistant`。
* 消息的首个 `REASONING_MESSAGE_CHUNK` 必须包含 `messageId`。
* 调用的首个 `TOOL_CALL_CHUNK` 必须同时包含 `toolCallId` 和 `toolCallName`。

首块缺少必填字段时消费方必须判为协议违规，不得自行生成标识符。

### 后续块

* 后续块若携带标识符，必须与正在延续的条目相同。不同标识符表示新条目，先关闭原条目再开启新条目。
* 后续块可以重复首块确定的字段，如文本消息的 `role` 或 `name`、工具调用的 `toolCallName` 或 `parentMessageId`，但值必须一致。冲突时消费方必须判为协议违规，默认值也算在内。例如未指定角色的消息默认属于 `assistant`，后续块不得另称其他角色。

> [!NOTE]
>
> 这与[子智能体归属规则](https://docs.ag-ui.com/spec/draft/events/subagents.md)处理后续块和首块 `subagentRunId` 冲突的原则相同。生产方对同一条目给出了矛盾信息，消费方无法作出正确选择。

### 关闭分块流

分块形式没有显式结束事件。以下情况表示流无法继续，消费方据此合成 `*_END`。

* 同一通道的新块开启另一条目时。
* 同一通道收到消息、工具调用、步骤、状态、自定义或推理事件时。四个不参与组装的例外为 `RAW`、`ACTIVITY_SNAPSHOT`、`ACTIVITY_DELTA`、`REASONING_ENCRYPTED_VALUE`，它们不会关闭任何条目。`SUBAGENT_STARTED` 另开新通道，也不影响本通道。
* 收到运行级事件 `RUN_STARTED`、`RUN_FINISHED`、`RUN_ERROR` 或 `MESSAGES_SNAPSHOT` 时关闭所有通道。所属子智能体终止时关闭其通道。

后续块属于父智能体还是某个子智能体的通道，由[归属规则](https://docs.ag-ui.com/spec/draft/events/subagents.md)决定。既无标识符也无标签时，优先延续父智能体已开启的同类流，否则延续唯一开启的同类流。多个子通道同时开启同类流而父通道没有时，必须因歧义拒绝。并行运行子智能体的生产方必须标明后续块归属。分块流不得比所属智能体存续更久，子智能体开启的条目最迟在其终止事件到达时关闭。

### 分块元数据

分块的 `metadata` 适用于由它合成的事件，按[元数据规则](https://docs.ag-ui.com/spec/draft/basic/metadata.md)合并到条目。后续块可只含元数据，例如最后一块只报告用量和结束原因。即使不追加内容，元数据仍会并入条目。


本文档由开发者文档平台 [Mintlify](https://mintlify.com) 构建并托管。