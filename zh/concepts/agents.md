# 智能体

> 了解智能体与用户交互协议中的智能体

# 智能体

智能体是 AG-UI 协议中负责处理请求并生成响应的核心组件。无论底层如何实现，前端应用都可以通过统一的接口，以标准方式与 AI 服务通信。

## 什么是智能体？

在 AG-UI 中，智能体是一个承担以下职责的类。

1. 管理对话状态和消息历史
2. 处理收到的消息和上下文
3. 通过事件驱动的流式接口生成响应
4. 遵循标准化的通信协议

智能体可以对接各类 AI 服务，包括以下几种。

* GPT-4、Claude 等大语言模型（LLM）
* 自定义 AI 系统
* 检索增强生成（RAG）系统
* 多智能体系统

## 智能体架构

AG-UI 中的所有智能体都继承 `AbstractAgent` 类。该类为以下功能提供基础。

* 状态管理
* 消息历史跟踪
* 事件流处理
* 工具使用

```typescript theme={null}
import { AbstractAgent } from "@ag-ui/client"

class MyAgent extends AbstractAgent {
  run(input: RunAgentInput): RunAgent {
    // Implementation details
  }
}
```

### 核心组件

AG-UI 智能体包含以下关键组件。

1. **配置**包括智能体 ID、线程 ID 和初始状态
2. **消息**记录用户和助手的对话历史
3. **状态**是在多次交互之间保留的结构化数据
4. **事件**是与客户端通信的标准化消息
5. **工具**是智能体用来与外部系统交互的函数

## 智能体类型

AG-UI 提供多种智能体实现，满足不同需求。

### AbstractAgent

所有智能体的基类，负责核心事件处理、状态管理和消息历史管理。

### HttpAgent

通过 HTTP 连接远程 AI 服务的具体实现。

```typescript theme={null}
import { HttpAgent } from "@ag-ui/client"

const agent = new HttpAgent({
  url: "https://your-agent-endpoint.com/agent",
  headers: {
    Authorization: "Bearer your-api-key",
  },
})
```

### 自定义智能体

可以扩展 `AbstractAgent` 来创建自定义智能体，对接任意 AI 服务。

```typescript theme={null}
class CustomAgent extends AbstractAgent {
  // Custom properties and methods

  run(input: RunAgentInput): RunAgent {
    // Implement the agent's logic
  }
}
```

## 实现智能体

### 基本实现

创建自定义智能体时，需要继承 `AbstractAgent` 类并实现必需的 `run` 方法。

```typescript theme={null}
import {
  AbstractAgent,
  RunAgent,
  RunAgentInput,
  EventType,
  BaseEvent,
} from "@ag-ui/client"
import { Observable } from "rxjs"

class SimpleAgent extends AbstractAgent {
  run(input: RunAgentInput): RunAgent {
    const { threadId, runId } = input

    return () =>
      new Observable<BaseEvent>((observer) => {
        // Emit RUN_STARTED event
        observer.next({
          type: EventType.RUN_STARTED,
          threadId,
          runId,
        })

        // Send a message
        const messageId = Date.now().toString()

        // Message start
        observer.next({
          type: EventType.TEXT_MESSAGE_START,
          messageId,
          role: "assistant",
        })

        // Message content
        observer.next({
          type: EventType.TEXT_MESSAGE_CONTENT,
          messageId,
          delta: "Hello, world!",
        })

        // Message end
        observer.next({
          type: EventType.TEXT_MESSAGE_END,
          messageId,
        })

        // Emit RUN_FINISHED event
        observer.next({
          type: EventType.RUN_FINISHED,
          threadId,
          runId,
        })

        // Complete the observable
        observer.complete()
      })
  }
}
```

## 智能体能力

AG-UI 协议中的智能体具备多种能力，可支持复杂的 AI 交互。

### 交互式通信

智能体通过事件流与前端应用建立双向通信通道，支持以下功能。

* 逐字符实时流式响应
* 用户与 AI 之间的即时反馈
* 长时间操作的进度提示
* 双向交换结构化数据

### 工具使用

智能体可借助工具执行操作、访问外部资源。关键在于工具由前端应用定义并传给智能体，因而系统灵活且易于扩展。

```typescript theme={null}
// Tool definition
const confirmAction = {
  name: "confirmAction",
  description: "Ask the user to confirm a specific action before proceeding",
  parameters: {
    type: "object",
    properties: {
      action: {
        type: "string",
        description: "The action that needs user confirmation",
      },
      importance: {
        type: "string",
        enum: ["low", "medium", "high", "critical"],
        description: "The importance level of the action",
      },
      details: {
        type: "string",
        description: "Additional details about the action",
      },
    },
    required: ["action"],
  },
}

// Running an agent with tools from the frontend
agent.runAgent({
  tools: [confirmAction], // Frontend-defined tools passed to the agent
  // other parameters
})
```

一次工具调用由以下一系列事件组成。

1. `TOOL_CALL_START` 表示工具调用开始
2. `TOOL_CALL_ARGS` 以流式方式传送调用参数
3. `TOOL_CALL_END` 标记工具调用结束

前端应用随后可以执行工具并将结果返回给智能体。这种双向流程支持复杂的人机协作工作流。

* 智能体可请求执行特定操作
* 人可以根据实际判断执行这些操作
* 结果会反馈给智能体，供其继续推理
* 智能体可以获知整个过程中做出的所有决策

这种机制尤其适用于构建人机协作界面。例如，[CopilotKit](https://docs.copilotkit.ai/) 的 [`useCopilotAction`](https://docs.copilotkit.ai/guides/frontend-actions) 钩子就采用了这一模式，简化了在 React 应用中定义和处理工具的过程。

通过工具机制让 AI 及时了解人的决策，应用就能保持上下文连贯，让用户和 AI 助手的协作更加自然。

### 状态管理

智能体在多次交互之间保留结构化状态。可以按以下方式使用这些状态。

* 通过 `STATE_DELTA` 事件增量更新
* 通过 `STATE_SNAPSHOT` 事件整体刷新
* 由智能体和前端共同访问
* 存储用户偏好、对话上下文或应用状态

```typescript theme={null}
// Accessing agent state
console.log(agent.state.preferences)

// State is automatically updated during agent runs
agent.runAgent().subscribe((event) => {
  if (event.type === EventType.STATE_DELTA) {
    // State has been updated
    console.log("New state:", agent.state)
  }
})
```

### 多智能体协作

AG-UI 支持智能体之间的交接与协作。

* 智能体可以将任务委派给其他专业智能体
* 多个智能体可以在同一工作流中协调配合
* 智能体之间可以传递状态和上下文
* 切换智能体时，前端保持一致的用户体验

例如，当用户需要编程帮助时，通用助手可以将任务交给专门的编程智能体，并一并传递对话上下文和具体需求。

### 人机协作工作流

智能体支持人工干预和协助。

* 智能体可以就具体决策征求人的意见
* 前端可以暂停智能体的执行，收到人工反馈后再恢复
* 专家可以在智能体输出定稿前审阅和修改内容
* 混合工作流将 AI 的效率与人的判断力结合起来

这样，应用就能让智能体作为协作伙伴参与工作，而无需全程自主决策。

### 对话记忆

智能体保留完整的对话消息历史。

* 先前的交互会影响后续响应
* 客户端和服务器同步消息历史
* 消息可包含文本、结构化数据和引用等丰富内容
* 可以管理上下文窗口，使其聚焦于相关信息

```typescript theme={null}
// Accessing message history
console.log(agent.messages)

// Adding a new user message
agent.messages.push({
  id: "msg_123",
  role: "user",
  content: "Can you explain that in more detail?",
})
```

### 元数据与监测

智能体可发送与内部处理过程有关的元数据。

* 通过自定义事件报告的推理步骤
* 性能指标和计时信息
* 来源引用和参考资料跟踪
* 不同候选响应的置信度

这些信息可以帮助前端展示智能体的决策过程，让用户了解结论是如何得出的。

## 使用智能体

实现或实例化智能体后，可以按以下方式使用。

```typescript theme={null}
// Create an agent instance
const agent = new HttpAgent({
  url: "https://your-agent-endpoint.com/agent",
})

// Add initial messages if needed
agent.messages = [
  {
    id: "1",
    role: "user",
    content: "Hello, how can you help me today?",
  },
]

// Run the agent
agent
  .runAgent({
    runId: "run_123",
    tools: [], // Optional tools
    context: [], // Optional context
  })
  .subscribe({
    next: (event) => {
      // Handle different event types
      switch (event.type) {
        case EventType.TEXT_MESSAGE_CONTENT:
          console.log("Content:", event.delta)
          break
        // Handle other events
      }
    },
    error: (error) => console.error("Error:", error),
    complete: () => console.log("Run complete"),
  })
```

## 智能体配置

智能体通过构造函数接收配置。

```typescript theme={null}
interface AgentConfig {
  agentId?: string // Unique identifier for the agent
  description?: string // Human-readable description
  threadId?: string // Conversation thread identifier
  initialMessages?: Message[] // Initial messages
  initialState?: State // Initial state object
}

// Using the configuration
const agent = new HttpAgent({
  agentId: "my-agent-123",
  description: "A helpful assistant",
  threadId: "thread-456",
  initialMessages: [
    { id: "1", role: "system", content: "You are a helpful assistant." },
  ],
  initialState: { preferredLanguage: "English" },
})
```

## 智能体状态管理

AG-UI 智能体会在多次交互间保留状态。

```typescript theme={null}
// Access current state
console.log(agent.state)

// Access messages
console.log(agent.messages)

// Clone an agent with its state
const clonedAgent = agent.clone()
```

## 小结

智能体是 AG-UI 协议的基础，为前端应用连接 AI 服务提供标准方式。实现 `AbstractAgent` 类即可自定义集成任意 AI 服务，同时为应用提供统一接口。

事件驱动架构支持现代 AI 应用所需的实时流式交互，标准化协议则确保不同实现之间相互兼容。


本文档使用开发者文档平台 [Mintlify](https://mintlify.com) 构建并托管。