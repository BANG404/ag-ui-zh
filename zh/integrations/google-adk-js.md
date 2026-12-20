# Google ADK JavaScript 快速入门

> 通过 AG-UI 端点运行原生 Google ADK JavaScript 智能体。

`@ag-ui/adk-js` 将服务端 Google ADK JavaScript 的 `Runner` 适配为 AG-UI 的 `AbstractAgent`。当智能体和 Web 运行时都在 Node.js 中运行时，可使用这个包。已有的 `@ag-ui/adk` 仍用作 Python ADK 中间件的 HTTP 客户端。

## 前置条件

* Node.js 20.19 或更高版本
* 1.x 版的 `@ag-ui/client` 和 `@ag-ui/core`（请使用依赖解析到 1.x 的 CopilotKit 版本）
* 从 [Google AI Studio](https://aistudio.google.com/apikey) 获取的 Gemini API 密钥

## 在应用中添加 ADK JavaScript

安装服务端依赖。

```bash theme={null}
npm install @ag-ui/adk-js @google/adk @copilotkit/runtime hono
```

`@ag-ui/adk-js` 需要 2.x 版 `@google/adk`。

在服务端读取的环境中设置 Gemini 密钥。

```dotenv theme={null}
GOOGLE_GENAI_API_KEY=your-api-key
GOOGLE_GENAI_USE_VERTEXAI=0
```

创建 `app/api/copilotkit/route.ts`。

```typescript theme={null}
import { ADKJSAgent } from "@ag-ui/adk-js"
import {
  CopilotRuntime,
  InMemoryAgentRunner,
  createCopilotEndpointSingleRoute,
} from "@copilotkit/runtime/v2"
import { Agent, InMemorySessionService } from "@google/adk"
import { handle } from "hono/vercel"

export const runtime = "nodejs"

const rootAgent = new Agent({
  name: "assistant",
  model: "gemini-2.5-flash",
  instruction: "Be concise and use frontend tools when appropriate.",
})

const copilotRuntime = new CopilotRuntime({
  agents: {
    assistant: new ADKJSAgent({
      appName: "assistant_app",
      sessionService: new InMemorySessionService(),
      agent: rootAgent,
      userId: "user-123", // resolve from server-side auth
    }),
  },
  runner: new InMemoryAgentRunner(),
})

const endpoint = createCopilotEndpointSingleRoute({
  runtime: copilotRuntime,
  basePath: "/api/copilotkit",
})

export const POST = handle(endpoint)
```

前端现在可以通过任意 AG-UI 客户端选择 `assistant` 智能体。使用 CopilotKit React 时，在 `CopilotKit` 提供器上设置 `runtimeUrl="/api/copilotkit"` 和 `agent="assistant"`。

## 运行与并发

不同线程可在同一个智能体实例上并发运行。同一用户在同一线程中发起第二次并发运行时，会收到 `THREAD_BUSY`。每次运行结束后 ADK 都会关闭所有工具集。如果根智能体共用可关闭的工具集，或保存单次运行的状态，请用工厂函数（`agent: () => new Workflow(...)`）为每次运行创建独立实例，也可以通过 `runner:` 传入配置完整的 Runner。客户端断开后发生的错误会交给 `logger`（默认为 `console`）。

## 集成支持的行为

* 流式助手消息和生命周期事件
* 后端与前端工具调用
* AG-UI 状态快照及符合 RFC 6902 的状态增量
* 将 ADK 的输入、确认和凭据请求转为可恢复中断。运行时自行请求确认的工具还必须让 `checkRequireConfirmation` 返回 `true`，或在 `FunctionTool` 上声明 `requireConfirmation`，因为 ADK 2.x 将批准绑定到指定工具。
* 恢复历史消息时保持消息 ID 稳定
* 展示 ADK 所报告的提供商或模型的词元用量
* 直接以 ADK `Workflow` 作为 `Runner` 的根节点（工作流节点会上报为子智能体，系统也能发现它们的前端工具）
* 为 ADK 多智能体树提供 AG-UI 子智能体协议支持（见下文）

该集成仅限服务端使用。切勿在浏览器组件中导入 `@ag-ui/adk-js` 或 `@google/adk`。有关工具、共享状态、生成式 UI 和中断，请参阅 [Dojo 在线示例](https://dojo.ag-ui.com/adk-js/feature/agentic_chat?openCopilot=true)。

## 子智能体

设置 `subagents: "steps"` 后，系统会在 ADK 子智能体工作前后发送 `STEP_STARTED` / `STEP_FINISHED`（`agent:<name>`）以及 `CUSTOM` 类型的 `MultiAgentHandoff` 事件。此模式适用于所有客户端，Dojo 多智能体页面也读取这些事件。`subagents: "attributed"` 还会启用 AG-UI 子智能体协议，包括 `SUBAGENT_STARTED/FINISHED/ERROR` 事件、事件与消息及中断上的 `subagentRunId`，以及恢复时沿用原 ID 继续运行挂起的子智能体。接收端需要 1.x 版 `@ag-ui/client`，旧客户端会在应用代码执行前拒绝这些事件类型。默认值为 `off`。


原文由开发者文档平台 [Mintlify](https://mintlify.com) 构建和托管。
