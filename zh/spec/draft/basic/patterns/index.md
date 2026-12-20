# 事件模式

> 生产方将事件组成流的方式 — 草案

> [!WARNING]
>
> **草案。** 这是 AG-UI 下一版本（1.1）的工作草案，内容仍可能变化，目前尚无 SDK 实现。当前正式版为 [1.0](https://docs.ag-ui.com/spec/1.0.md)，草案的变化见[主要变更](https://docs.ag-ui.com/spec/draft/changelog.md)。

本页定义核心协议的事件模式，即生产方将事件组成流的方式。每种[传输](https://docs.ag-ui.com/spec/draft/basic/transports.md)都支持全部模式，区别仅在分帧和传递方式。

协议方向固定。事件由生产方发往消费方，每次交互中消费方只在开始时发送一次[运行输入](https://docs.ag-ui.com/spec/draft/basic/run-input.md)。生产方不得要求消费方在运行中途发消息。需要外部输入时结束本次运行，下次运行通过中断及恢复条目或在输入消息中回答待处理的[前端工具调用](https://docs.ag-ui.com/spec/draft/events/tool-calls.md#frontend-tools)来提交答案。

## 流式传输

长值逐段传输。`*_START` 开启条目，内容事件追加数据，`*_END` 关闭条目。也可用分块简写压缩这三个阶段。文本消息、工具调用和推理消息均采用此方式。

```mermaid theme={null}
sequenceDiagram
    participant Producer
    participant Consumer
    Producer->>Consumer: *_START (id)
    Producer->>Consumer: content (id, delta) ×N
    Producer->>Consumer: *_END (id)
```

见[流式消息](https://docs.ag-ui.com/spec/draft/basic/patterns/streaming.md)。

## 快照与增量

智能体状态、活动和会话等不断变化的值通过快照整体替换，通过 RFC 6902 JSON Patch 增量修改。

```mermaid theme={null}
sequenceDiagram
    participant Producer
    participant Consumer
    Producer->>Consumer: *_SNAPSHOT (the whole value)
    Producer->>Consumer: *_DELTA (a patch) ×N
    Producer->>Consumer: *_SNAPSHOT (resynchronise)
```

见[快照与增量](https://docs.ag-ui.com/spec/draft/basic/patterns/snapshots.md)。

## 中断与恢复

需要批准或补充缺失值等外部输入时，运行以中断结果结束。后续运行在输入中携带答案。

```mermaid theme={null}
sequenceDiagram
    participant Application
    participant Agent
    Application->>Agent: RunAgentInput
    Agent->>Application: … events …
    Agent->>Application: RUN_FINISHED (outcome: interrupt)
    Note over Application: gathers the answer
    Application->>Agent: RunAgentInput (resume: answers)
    Agent->>Application: RUN_STARTED …
```

见[中断与恢复](https://docs.ag-ui.com/spec/draft/basic/patterns/interrupt-resume.md)。

## 新增模式

所有协议功能都由这些模式构建。后续版本如引入新模式，将在本页定义。模式完全以事件和运行输入表示，传输层无需修改即可支持。


本文档由开发者文档平台 [Mintlify](https://mintlify.com) 构建并托管。