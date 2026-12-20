# Omnara 快速入门

> 通过任意 AG-UI 前端与持久运行的托管 Omnara 智能体对话。

`@ag-ui/omnara` 将 AG-UI 前端连接到 [Omnara](https://omnara.com) 智能体。每位用户的每个聊天线程都拥有独立智能体，由 Omnara 配置档案或内联定义启动，在两次请求之间仍在 Omnara 中持续运行。

## 前置条件

* Node.js 22.12 或更高版本
* 1.x 版的 `@ag-ui/client` 和 `@ag-ui/core`（使用依赖解析到 1.x 的 CopilotKit 版本）
* 一个 Omnara 项目、在项目中具备开发者角色的[组织 API 密钥](https://docs.omnara.com/api/authentication#org-api-keys-for-services)以及用于启动智能体的[配置档案](https://docs.omnara.com/agents/configuration)（也可以使用下文的内联定义）

## 将 Omnara 添加到应用

安装服务端依赖。

```bash theme={null}
npm install @ag-ui/omnara @copilotkit/runtime hono
```

在服务端读取的环境中设置密钥和项目信息。

```dotenv theme={null}
OMNARA_API_KEY=omnara_org_v1_...
OMNARA_ORG_ID=org_...
OMNARA_PROJECT_ID=proj_...
```

创建 `app/api/copilotkit/route.ts`。每次请求都会构建智能体，因此 `user` 来自你的身份验证系统。

```typescript theme={null}
import { OmnaraAgent } from "@ag-ui/omnara"
import {
  CopilotRuntime,
  InMemoryAgentRunner,
  createCopilotEndpointSingleRoute,
} from "@copilotkit/runtime/v2"
import { handle } from "hono/vercel"
import { getSession } from "@/lib/auth" // your server-side auth

export const runtime = "nodejs"

const copilotRuntime = new CopilotRuntime({
  agents: async ({ request }) => {
    const session = await getSession(request)
    return {
      assistant: new OmnaraAgent({
        orgId: process.env.OMNARA_ORG_ID!,
        projectId: process.env.OMNARA_PROJECT_ID!,
        profile: "support-agent",
        user: { id: session.userId, name: session.userName },
      }),
    }
  },
  runner: new InMemoryAgentRunner(),
})

const endpoint = createCopilotEndpointSingleRoute({
  runtime: copilotRuntime,
  basePath: "/api/copilotkit",
})

export const POST = handle(endpoint)
```

`apiKey` 默认读取 `OMNARA_API_KEY`。如需从内联[智能体配置](https://docs.omnara.com/agents/configuration)启动，可用 `definition` 替换 `profile`。每个组织初始的[模型提供商](https://docs.omnara.com/organization/model-providers)都是 `omnara-openrouter`。

```typescript theme={null}
definition: {
  source: {
    version: "v1",
    instruction: "Be concise and use the page's tools when they help.",
    model: { provider_config: "omnara-openrouter", name: "anthropic/claude-fable-5.1" },
  },
},
```

前端现在可以通过任意 AG-UI 客户端选择 `assistant` 智能体。使用 CopilotKit React 时，在 `CopilotKit` 提供器上设置 `runtimeUrl="/api/copilotkit"` 和 `agent="assistant"`。

## 线程、运行与停止

系统根据智能体、用户和线程 ID 确定线程使用的智能体，并在多次运行间复用它。因此，修改配置档案或定义只对新线程生效。关闭标签页或断开连接不会取消任务。下次运行会从 Omnara 日志补齐聊天记录。`abortRun()`（CopilotKit 的停止按钮）会取消智能体和运行中的子智能体。线程 ID 来自客户端，请在 `beforeRequestMiddleware` 中检查调用者是否拥有线程。每个线程只属于一位用户，切换身份继续聊天时请新建线程。

## 集成支持的行为

* 流式传输文本和推理，每次运行结束时提供 Omnara 日志快照
* Omnara 的[内置工具](https://docs.omnara.com/tools/built-in)和 [MCP 工具](https://docs.omnara.com/tools/mcp)调用及其结果
* 将前端工具作为[自定义工具](https://docs.omnara.com/tools/custom)添加到线程的智能体（运行结束时带有 `pendingToolCallIds`），以及由服务器执行的后端工具（`backendTools`）
* 将 Omnara 的[审批与提问](https://docs.omnara.com/events/interactions)转为可恢复的中断，包括子智能体的请求
* [子智能体](https://docs.omnara.com/tools/built-in#subagents)报告，以及从其他渠道（Omnara 控制台、API）发送并带有发送者 `name` 的消息
* 应用上下文、图片与文档附件
* 稳定的 `RUN_ERROR` 错误码。上游错误文本交给 `onError`，不会发给客户端

该集成仅限服务端。切勿在浏览器组件中导入 `@ag-ui/omnara`。有关选项、恢复载荷和限制，请参阅 [Dojo 在线示例](https://dojo.ag-ui.com/omnara/feature/tool_based_generative_ui)和[软件包 README](https://github.com/ag-ui-protocol/ag-ui/tree/main/integrations/community/omnara/typescript)。


原文由开发者文档平台 [Mintlify](https://mintlify.com) 构建和托管。
