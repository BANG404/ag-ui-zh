# 中间件

> 通过 AG-UI 连接现有协议、进程内智能体或自定义解决方案

# 简介

中间件实现可将**现有协议和应用转换为 AG-UI 事件**。这种方式连接现有系统与 AG-UI，特别适合为已有应用添加智能体能力。

## 何时使用中间件实现

中间件方式较为灵活。它将现有协议和应用转换为 AG-UI 事件，把现有系统连接到 AG-UI。

中间件适用于以下情况。

* 需要将**现有协议或 API** 转换为**通用格式**
* 需要在**现有系统或框架**的约束下工作
* **无法直接控制**智能体框架或系统

## 本教程将构建什么

本指南将创建一个具备以下特点的中间件智能体。

1. 扩展 `AbstractAgent` 类
2. 连接 OpenAI 的 GPT-4o 模型
3. 将 OpenAI 响应转换为 AG-UI 事件
4. 与应用在同一进程内运行

这种方式既便于灵活集成现有代码库，也能保留 AG-UI 协议的完整能力。

现在开始。

## 前置条件

开始前，请确保已具备以下条件。

* [Node.js](https://nodejs.org/) **v16 或更高版本**
* 一个 **OpenAI API 密钥**

### 1. 提供 OpenAI API 密钥

首先设置 API 密钥。

```bash theme={null}
# Set your OpenAI API key
export OPENAI_API_KEY=your-api-key-here
```

### 2. 安装构建工具

安装以下工具。

```bash theme={null}
brew install protobuf
```

```bash theme={null}
npm i nx
```

```bash theme={null}
curl -fsSL https://get.pnpm.io/install.sh | sh -
```

## 第 1 步　搭建集成项目骨架

首先克隆仓库。

```bash theme={null}
git clone git@github.com:ag-ui-protocol/ag-ui.git
cd ag-ui/
```

复制 middleware-starter 模板，创建 OpenAI 集成。

```bash theme={null}
cp -r integrations/middleware-starter integrations/openai
```

### 更新元数据

打开 `integrations/openai/package.json`，更新字段以匹配新文件夹。

```json theme={null}
{
  "name": "@ag-ui/openai",
  "author": "Your Name <your-email@example.com>",
  "version": "0.0.1",

  ... rest of package.json
}
```

接下来，更新 `integrations/openai/src/index.ts` 中的类名。

```ts theme={null}
// change the name to OpenAIAgent
export class OpenAIAgent extends AbstractAgent {}
```

最后，在 `apps/dojo/src/menu.ts` 中添加集成，将其接入 dojo。

```ts theme={null}
// ...
export const menuIntegrations: MenuIntegrationConfig[] = [
  // ...

  {
    id: "openai",
    name: "OpenAI",
    features: ["agentic_chat"],
  },
]
```

还要更新 `apps/dojo/src/agents.ts`。

```ts theme={null}
// ...
import { OpenAIAgent } from "@ag-ui/openai"

export const agentsIntegrations: AgentIntegrationConfig[] = [
  // ...

  {
    id: "openai",
    agents: async () => {
      return {
        agentic_chat: new OpenAIAgent(),
      }
    },
  },
]
```

## 第 2 步　将包添加到 dojo 依赖

打开 `apps/dojo/package.json` 并添加 `@ag-ui/openai` 包。

```json theme={null}
{
  "name": "demo-viewer",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "next lint"
  },
  "dependencies": {
    "@ag-ui/agno": "workspace:*",
    "@ag-ui/langgraph": "workspace:*",
    "@ag-ui/mastra": "workspace:*",
    "@ag-ui/middleware-starter": "workspace:*",
    "@ag-ui/server-starter": "workspace:*",
    "@ag-ui/server-starter-all-features": "workspace:*",
    "@ag-ui/vercel-ai-sdk": "workspace:*",
    "@ag-ui/openai": "workspace:*", <- Add this line

  ... rest of package.json
}
```

## 第 3 步　启动 dojo

现在来看看运行效果。

```bash theme={null}
# Install dependencies
pnpm install

# Compile the project and run the dojo
pnpm dev
```

访问 [http://localhost:3000](http://localhost:3000)，在下拉菜单中选择 **OpenAI**。此时占位智能体会回复 **Hello world!**

占位智能体的工作方式如下。

```ts theme={null}
// integrations/openai/src/index.ts
import {
  AbstractAgent,
  BaseEvent,
  EventType,
  RunAgentInput,
} from "@ag-ui/client"
import { Observable } from "rxjs"

export class OpenAIAgent extends AbstractAgent {
  run(input: RunAgentInput): Observable<BaseEvent> {
    const messageId = Date.now().toString()
    return new Observable<BaseEvent>((observer) => {
      observer.next({
        type: EventType.RUN_STARTED,
        threadId: input.threadId,
        runId: input.runId,
      } as any)

      observer.next({
        type: EventType.TEXT_MESSAGE_START,
        messageId,
      } as any)

      observer.next({
        type: EventType.TEXT_MESSAGE_CONTENT,
        messageId,
        delta: "Hello world!",
      } as any)

      observer.next({
        type: EventType.TEXT_MESSAGE_END,
        messageId,
      } as any)

      observer.next({
        type: EventType.RUN_FINISHED,
        threadId: input.threadId,
        runId: input.runId,
      } as any)

      observer.complete()
    })
  }
}
```

## 第 4 步　连接 OpenAI 与 AG-UI

接下来将占位实现改成可以流式返回 OpenAI 生成内容的真正智能体。

### 安装 OpenAI SDK

首先需要安装 OpenAI SDK。

```bash theme={null}
cd integrations/openai
pnpm install openai
```

### 回顾 AG-UI

AG-UI 智能体继承 `AbstractAgent` 并发送一系列事件，传达以下信息。

* 生命周期事件（`RUN_STARTED`、`RUN_FINISHED`、`RUN_ERROR`）
* 内容事件（`TEXT_MESSAGE_*`、`TOOL_CALL_*` 等）

### 实现流式智能体

接下来将占位智能体改造成真正的 OpenAI 集成。关键变化是连接 OpenAI API，通过 AG-UI 事件流式返回响应，取代写死的“Hello world!”消息。

实现沿用占位智能体的事件流程，在构造函数中初始化 OpenAI 客户端，用实际 API 调用替换模拟响应。如果响应中有工具调用，也会一并处理，让智能体能在需要时使用函数。

```typescript theme={null}
// integrations/openai/src/index.ts
import {
  AbstractAgent,
  RunAgentInput,
  EventType,
  BaseEvent,
} from "@ag-ui/client"
import { Observable } from "rxjs"

import { OpenAI } from "openai"

export class OpenAIAgent extends AbstractAgent {
  private openai: OpenAI

  constructor(openai?: OpenAI) {
    super()
    // Initialize OpenAI client - uses OPENAI_API_KEY from environment if not provided
    this.openai = openai ?? new OpenAI()
  }

  run(input: RunAgentInput): Observable<BaseEvent> {
    return new Observable<BaseEvent>((observer) => {
      // Same as before - emit RUN_STARTED to begin
      observer.next({
        type: EventType.RUN_STARTED,
        threadId: input.threadId,
        runId: input.runId,
      } as any)

      // NEW: Instead of hardcoded response, call OpenAI's API
      this.openai.chat.completions
        .create({
          model: "gpt-4o",
          stream: true, // Enable streaming for real-time responses
          // Convert AG-UI tools format to OpenAI's expected format
          tools: input.tools.map((tool) => ({
            type: "function",
            function: {
              name: tool.name,
              description: tool.description,
              parameters: tool.parameters,
            },
          })),
          // Transform AG-UI messages to OpenAI's message format
          messages: input.messages.map((message) => ({
            role: message.role as any,
            content: message.content ?? "",
            // Include tool calls if this is an assistant message with tools
            ...(message.role === "assistant" && message.toolCalls
              ? {
                  tool_calls: message.toolCalls,
                }
              : {}),
            // Include tool call ID if this is a tool result message
            ...(message.role === "tool"
              ? { tool_call_id: message.toolCallId }
              : {}),
          })),
        })
        .then(async (response) => {
          const messageId = Date.now().toString()

          // NEW: Stream each chunk from OpenAI's response
          for await (const chunk of response) {
            // Handle text content chunks
            if (chunk.choices[0].delta.content) {
              observer.next({
                type: EventType.TEXT_MESSAGE_CHUNK, // Chunk events open and close messages automatically
                messageId,
                delta: chunk.choices[0].delta.content,
              } as any)
            }
            // Handle tool call chunks (when the model wants to use a function)
            else if (chunk.choices[0].delta.tool_calls) {
              let toolCall = chunk.choices[0].delta.tool_calls[0]

              observer.next({
                type: EventType.TOOL_CALL_CHUNK,
                toolCallId: toolCall.id,
                toolCallName: toolCall.function?.name,
                parentMessageId: messageId,
                delta: toolCall.function?.arguments,
              } as any)
            }
          }

          // Same as before - emit RUN_FINISHED when complete
          observer.next({
            type: EventType.RUN_FINISHED,
            threadId: input.threadId,
            runId: input.runId,
          } as any)

          observer.complete()
        })
        // NEW: Handle errors from the API
        .catch((error) => {
          observer.next({
            type: EventType.RUN_ERROR,
            message: error.message,
          } as any)

          observer.error(error)
        })
    })
  }
}
```

### 内部如何运作？

下面分解智能体执行的操作。

1. **准备** 创建 OpenAI 客户端并发送 `RUN_STARTED`
2. **请求** 使用 `stream: true` 将用户消息发送给 `chat.completions`
3. **流式传输** 将各片段作为 `TEXT_MESSAGE_CHUNK` 或 `TOOL_CALL_CHUNK` 转发
4. **结束** 发送 `RUN_FINISHED`（出错时发送 `RUN_ERROR`），然后结束可观察对象的流

## 第 5 步　与智能体聊天

重新加载 dojo 页面并开始输入。你会看到 GPT-4o 实时逐字输出答案。

## 将 AG-UI 连接到任意协议

刚刚实现的模式先转换输入，再转发流式片段并发送 AG-UI 事件，几乎适用于所有后端。

* REST 或 GraphQL API
* WebSocket
* MQTT 等物联网协议

## 将智能体连接到前端

[CopilotKit](https://docs.copilotkit.ai) 等工具已支持 AG-UI，并提供即插即用的 React 组件。只需指向智能体端点，即可获得功能完整的聊天界面。

## 分享集成

你是否开发了可供他人复用的自定义适配器？欢迎向社区贡献！

1. 派生一份 [AG-UI 仓库](https://github.com/ag-ui-protocol/ag-ui)
2. 在 `integrations` 下添加你的包。详情与命名约定见[贡献指南](https://docs.ag-ui.com/development/contributing.md)。
3. 提交拉取请求，说明使用场景和设计决策

如果有问题、需要反馈或希望先验证想法，可以在 [AG-UI GitHub Discussions 讨论区](https://github.com/orgs/ag-ui-protocol/discussions)发起讨论。

你的集成有机会随下一版本发布，帮助整个 AG-UI 生态发展。

## 小结

现在你已经拥有功能完整的 OpenAI AG-UI 适配器和用于测试的本地实验环境。接下来可以继续尝试以下操作。

* 添加工具调用，增强智能体能力
* 将集成发布到 npm
* 将 AG-UI 连接到其他模型或服务

祝开发愉快！


本文档使用开发者文档平台 [Mintlify](https://mintlify.com) 构建并托管。