# 架构

> 组件、作为交互单元的运行及其设计原则 — 草案

> [!WARNING]
>
> **草案。** 这是 AG-UI 下一版本（1.1）的工作草案，内容仍可能变化，目前尚无 SDK 实现。当前正式版为 [1.0](https://docs.ag-ui.com/spec/1.0.md)，草案的变化见[主要变更](https://docs.ag-ui.com/spec/draft/changelog.md)。

AG-UI 通过单一通道连接智能体与面向用户的应用。每个请求都对应一条有序、带类型的事件流。用户看到的文本、工具调用、推理、状态和进度都在流中传递，无需其他通道。

## 核心组件

```mermaid theme={null}
graph LR
    subgraph "Application"
        UI[User Interface]
        C[AG-UI Client<br/>middleware · enforcement · verification]
        UI --- C
    end
    subgraph "Agent side"
        E[Agent Endpoint]
        B[Framework Bridge]
        A[Agent / LLM framework]
        E --- B
        B --- A
    end
    C -- "RunAgentInput" --> E
    E -- "event stream" --> C
```

### 应用

直接面向用户。应用渲染事件流，执行自己声明的[工具调用](https://docs.ag-ui.com/spec/draft/events/tool-calls.md)，维护智能体与它共享的[状态](https://docs.ag-ui.com/spec/draft/events/state.md)，并决定哪些操作需要用户同意。

### 客户端

消费方的协议实现，通常是 SDK。它发送[运行输入](https://docs.ag-ui.com/spec/draft/basic/run-input.md)，让响应依次经过[处理流水线](https://docs.ag-ui.com/spec/draft/basic/processing.md)中的兼容性转换、中间件、规则执行、分块展开和校验，最后交给应用一条可信的事件流。

### 智能体端点及其桥接器

二者构成生产方。桥接器将框架原生事件转换为协议事件，端点实现[传输绑定](https://docs.ag-ui.com/spec/draft/basic/transports.md)。协议不包含特定框架的概念，因此同一个客户端可以对接任何框架。

### 中间件

任一方都可在客户端流水线中安装这类代码。中间件在规则执行阶段剔除任何内容**之前**就能看到所有事件，因此兼容层可转换[已废弃结构](https://docs.ag-ui.com/spec/draft/basic/versioning.md#retired-shapes)，扩展也能处理当前版本尚未定义的内容。

## 运行

运行是交互的基本单元。消费方通过一个 `RunAgentInput` 发起交互，生产方以事件响应。[运行生命周期](https://docs.ag-ui.com/spec/draft/events/lifecycle.md)划定每次运行的边界，请求的运行之前可能还有历史回放。多次运行沿同一线程累积消息和状态，构成一次会话。

```mermaid theme={null}
sequenceDiagram
    participant Application
    participant Agent

    Application->>Agent: RunAgentInput (threadId, runId, messages, tools, state)
    Agent->>Application: RUN_STARTED
    Agent->>Application: … messages, tool calls, state, activity …
    Agent->>Application: RUN_FINISHED (outcome, usage)
    Note over Application: renders, executes, stores
    Application->>Agent: next RunAgentInput (same threadId)
```

## 设计原则

1. **让接入智能体尽可能简单。** 桥接器只需做转换，把框架输出映射到少数几类事件。所有可选部分都可以省略，只有运行生命周期是必需的。

2. **交互包含所有可观察行为。** 智能体的可见行为都在交互内传递。只要记录每次运行输入和响应事件，就能重建界面在每一刻掌握的信息。因此协议可测试、可回放，且与传输方式无关。

3. **宽读严写。** 生产方必须只发送模式定义的内容，消费方遇到无法识别的内容时必须发出警告、剔除该内容并继续。详见[处理模型](https://docs.ag-ui.com/spec/draft/basic/processing.md)，其中还解释了为何已知值格式错误时处理方式恰好相反。

4. **中间件先于规则执行。** 剔除内容之前先允许转换。旧结构可在边界处转换，新结构可传给能识别它的组件，让双方都能跟上协议演进。

5. **传输只是绑定。** 线上编码不会改变语义。SSE 文本和 protobuf 帧使用相同事件与规则，各实现通过共享字节样本集确保一致。


本文档由开发者文档平台 [Mintlify](https://mintlify.com) 构建并托管。