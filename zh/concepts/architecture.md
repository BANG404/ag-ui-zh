# 核心架构

> 了解 AG-UI 如何连接前端应用与 AI 智能体

智能体与用户交互协议（AG-UI）采用灵活的事件驱动架构，让前端应用与 AI 智能体顺畅、高效地通信。本文介绍核心架构组件和概念。

## 设计原则

AG-UI 轻量、约束少，易于集成多种智能体实现。它的灵活性来自以下简单要求。

1. **事件驱动通信**。智能体在执行期间按需发送 16 种标准事件中的任意一种，形成供客户端处理的更新流。

2. **双向交互**。智能体接收用户输入，让人和 AI 在工作流中紧密协作。

协议内置的中间件层通过以下两种方式提升兼容性。

* **灵活的事件结构**。事件只需与 AG-UI 兼容，格式无需完全一致。现有智能体框架只需少量改动即可适配原生事件格式。

* **传输方式无关**。AG-UI 允许开发者根据架构选择最合适的事件传输机制，支持服务器发送事件（SSE）、Webhook、WebSocket 等。

这种务实的设计让开发者无需大幅改动现有智能体实现或前端应用即可采用 AG-UI。

## 架构概览

AG-UI 采用客户端与服务器架构，将智能体与应用之间的通信标准化。

```mermaid theme={null}
flowchart LR
    subgraph "Frontend"
        App["Application"]
        Client["AG-UI Client"]
    end

    subgraph "Backend"
        A1["AI Agent A"]
        P["Secure Proxy"]
        A2["AI Agent B"]
        A3["AI Agent C"]
    end

    App <--> Client
    Client <-->|"AG-UI Protocol"| A1
    Client <-->|"AG-UI Protocol"| P
    P <-->|"AG-UI Protocol"| A2
    P <-->|"AG-UI Protocol"| A3

    class P mintStyle;
    classDef mintStyle fill:#E0F7E9,stroke:#66BB6A,stroke-width:2px,color:#000000;

    style App rx:5, ry:5;
    style Client rx:5, ry:5;
    style A1 rx:5, ry:5;
    style P rx:5, ry:5;
    style A2 rx:5, ry:5;
    style A3 rx:5, ry:5;
```

* **应用**指面向用户的聊天应用或其他集成 AI 的应用。
* **AG-UI 客户端**包括 `HttpAgent` 等通用通信客户端，以及对接现有协议的专用客户端。
* **智能体**指处理请求并生成流式响应的后端 AI 智能体。
* **安全代理**是提供额外能力并充当安全代理的后端服务。

## 核心组件

### 协议层

AG-UI 的协议层为智能体通信提供灵活的基础。

* **通用兼容性**。实现 `run(input: RunAgentInput) -> Observable<BaseEvent>` 即可连接任意协议。

协议的核心抽象让应用可以运行智能体并接收事件流。

```typescript theme={null}
// Core agent execution interface
type RunAgent = () => Observable<BaseEvent>

class MyAgent extends AbstractAgent {
  run(input: RunAgentInput): RunAgent {
    const { threadId, runId } = input
    return () =>
      from([
        { type: EventType.RUN_STARTED, threadId, runId },
        {
          type: EventType.MESSAGES_SNAPSHOT,
          messages: [
            { id: "msg_1", role: "assistant", content: "Hello, world!" }
          ],
        },
        { type: EventType.RUN_FINISHED, threadId, runId },
      ])
  }
}
```

### 标准 HTTP 客户端

AG-UI 提供标准 HTTP 客户端 `HttpAgent`。只要端点能接收请求体类型为 `RunAgentInput` 的 POST 请求并返回 `BaseEvent` 对象流，就可以用它连接。

`HttpAgent` 支持以下传输方式。

* **HTTP SSE（服务器发送事件）**

  * 基于文本的流式传输，兼容性广
  * 易于阅读和调试

* **HTTP 二进制协议**
  * 高性能、节省空间的自定义传输方式
  * 适用于生产环境的可靠二进制序列化

### 消息类型

AG-UI 为智能体通信的不同环节定义了多类事件。

* **生命周期事件**

  * `RUN_STARTED`, `RUN_FINISHED`, `RUN_ERROR`
  * `STEP_STARTED`, `STEP_FINISHED`

* **文本消息事件**

  * `TEXT_MESSAGE_START`, `TEXT_MESSAGE_CONTENT`, `TEXT_MESSAGE_END`

* **工具调用事件**

  * `TOOL_CALL_START`, `TOOL_CALL_ARGS`, `TOOL_CALL_END`

* **状态管理事件**

  * `STATE_SNAPSHOT`, `STATE_DELTA`, `MESSAGES_SNAPSHOT`

* **特殊事件**
  * `RAW`, `CUSTOM`

## 运行智能体

创建客户端实例并调用其执行方法即可运行智能体。

```typescript theme={null}
// Create an HTTP agent client
const agent = new HttpAgent({
  url: "https://your-agent-endpoint.com/agent",
  agentId: "unique-agent-id",
  threadId: "conversation-thread"
});

// Start the agent and handle events
agent.runAgent({
  tools: [...],
  context: [...]
}).subscribe({
  next: (event) => {
    // Handle different event types
    switch(event.type) {
      case EventType.TEXT_MESSAGE_CONTENT:
        // Update UI with new content
        break;
      // Handle other event types
    }
  },
  error: (error) => console.error("Agent error:", error),
  complete: () => console.log("Agent run complete")
});
```

## 状态管理

AG-UI 通过专用事件高效管理状态。

* `STATE_SNAPSHOT` 表示某一时刻的完整状态
* `STATE_DELTA` 使用 JSON Patch 格式（RFC 6902）描述增量状态变更
* `MESSAGES_SNAPSHOT` 包含完整的对话历史

这些事件让客户端能以较少的数据传输量高效管理状态。

## 工具与交接

AG-UI 通过标准事件支持智能体之间的交接和工具使用。

* 工具定义通过 `runAgent` 参数传递
* 工具调用按 `TOOL_CALL_START` → `TOOL_CALL_ARGS` → `TOOL_CALL_END` 的事件序列流式传输
* 智能体可以将任务交给其他智能体，并保持上下文连贯

## 事件

AG-UI 的所有通信都基于具有明确类型的事件。每个事件均继承自 `BaseEvent`。

```typescript theme={null}
interface BaseEvent {
  type: EventType
  timestamp?: number
  rawEvent?: any
}
```

事件具有严格的类型约束并经过校验，确保组件之间通信可靠。


本文档使用开发者文档平台 [Mintlify](https://mintlify.com) 构建并托管。