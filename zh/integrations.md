# 集成

> AG-UI 集成清单

以下集成展示了智能体与用户交互协议（AG-UI）支持的功能及其在不同场景下的用法。

## 前端集成

* **[CopilotKit](https://copilotkit.ai)** — 为产品添加 AI 助手。

## 智能体框架

* **[LangChain](https://www.langchain.com/langgraph)** — 平衡开发者的控制权与智能体的自主性。
* **[Microsoft Agent Framework](https://github.com/microsoft/agent-framework)** — 支持 Python 和 .NET，用于构建、编排和部署 AI 智能体及多智能体工作流。
* **[Google ADK](https://google.github.io/adk-docs/)** — Google 推出的开发套件，使用 Gemini 模型构建 AI 智能体。AG-UI 支持 [Python 中间件](https://github.com/ag-ui-protocol/ag-ui/tree/main/integrations/adk-middleware/python)和 [JavaScript 运行时集成](https://docs.ag-ui.com/integrations/google-adk-js.md)，另有 [ADK JavaScript 在线演示](https://dojo.ag-ui.com/adk-js/feature/agentic_chat?openCopilot=true)。
* **[Google Antigravity](https://github.com/google-antigravity/antigravity-sdk-python)** — Google 的智能体运行框架 SDK，在同一个本地进程中运行模型、工具和会话。
* **[AWS Strands Agents](https://github.com/strands-agents/sdk-python)** — 以模型为核心构建 AI 智能体。
* **[Mastra](https://mastra.ai)** — TypeScript 智能体框架。
* **[Pydantic AI](https://github.com/pydantic/pydantic-ai)** — 用 Python 构建生产级 AI 智能体。
* **[Agno](https://agno.com)** — 用于构建多智能体系统的全栈框架。
* **[LlamaIndex](https://www.llamaindex.ai)** — 面向大语言模型应用的数据框架，支持 RAG 和工作流编排。
* **[CrewAI](https://crewai.com)** — 借助强大的 AI 智能体简化各行业的工作流。
* **[AG2](https://ag2.ai)** — 开源智能体操作系统。
* **[Claude Managed Agents](https://platform.claude.com/docs/en/managed-agents/overview)** — Anthropic 托管的智能体会话，可通过 TypeScript、Python 和 .NET 接入 AG-UI。
* **[Claude Agent SDK](https://github.com/ag-ui-protocol/ag-ui/tree/main/integrations/claude-agent-sdk)** — Anthropic 本地智能体 SDK，通过 AG-UI 提供服务。
* **[Langroid](https://github.com/ag-ui-protocol/ag-ui/tree/main/integrations/langroid)** — 用于构建多智能体大语言模型应用的轻量级 Python 框架。
* **[OpenAI Agents SDK](https://openai.github.io/openai-agents-python/)** — OpenAI 用于构建智能体应用的 Python 框架。
* **[Cloudflare Agents](https://github.com/ag-ui-protocol/ag-ui/tree/main/integrations/community/cloudflare-agents)** — 在 Cloudflare Workers 和 Durable Objects 上运行智能体，通过 AG-UI 提供服务。
* **[Omnara](https://omnara.com)** — 支持持久运行的托管智能体的开源控制平面，通过 TypeScript 接入 AG-UI（[快速入门](https://docs.ag-ui.com/integrations/omnara)）。

## 基础设施与部署

* **[Amazon Bedrock AgentCore](https://aws.amazon.com/bedrock/agentcore/)** — 将 AG-UI 智能体部署到生产环境的全托管基础设施，提供原生协议支持、托管身份验证、会话隔离和自动扩缩容。参见[部署指南](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/runtime-agui.html)和[公告](https://aws.amazon.com/about-aws/whats-new/2026/03/amazon-bedrock-agentcore-runtime-ag-ui-protocol/)。

## 规范与标准

* **[Oracle Open Agent Spec](http://oracle.github.io/agent-spec/)** — 用于定义智能体系统的可移植语言。
* **[A2A Middleware](https://a2a-protocol.org/)** — 为智能体互操作提供统一语言。

## 生成式 UI

* **[A2UI](https://github.com/google/A2UI)** — 以声明式方式生成丰富的交互界面。
* **[MCP Apps](https://blog.modelcontextprotocol.io/posts/2025-11-21-mcp-apps/)** — 直接在聊天界面中渲染 MCP 服务器提供的交互组件。

## SDK

\| [Kotlin](https://github.com/ag-ui-protocol/ag-ui/blob/main/docs/sdk/kotlin/overview.mdx)
\| [Golang](https://github.com/ag-ui-protocol/ag-ui/blob/main/docs/sdk/go/overview.mdx)
\| [Dart](https://github.com/ag-ui-protocol/ag-ui/tree/main/sdks/community/dart)
\| [Java](https://github.com/ag-ui-protocol/ag-ui/blob/main/docs/sdk/java/overview.mdx)
\| [Rust](https://github.com/ag-ui-protocol/ag-ui/tree/main/sdks/community/rust/crates/ag-ui-client)
\| [Ruby](https://github.com/ag-ui-protocol/ag-ui/tree/main/sdks/community/ruby)
\| [C++](https://github.com/ag-ui-protocol/ag-ui/tree/main/sdks/community/c%2B%2B)
\| [.NET](https://github.com/ag-ui-protocol/ag-ui/tree/main/sdks/dotnet/samples/GettingStarted)

#### 即将推出

\| [Nim](https://github.com/ag-ui-protocol/ag-ui/pull/29)
\| [Flowise](https://github.com/ag-ui-protocol/ag-ui/issues/367)
\| [Langflow](https://github.com/ag-ui-protocol/ag-ui/issues/366)

### 客户端

\| [CopilotKit](https://docs.copilotkit.ai/direct-to-llm/guides/quickstart)
\| [终端 + 智能体](https://docs.ag-ui.com/quickstart/clients.md)
\| [聊天平台（Slack、Microsoft Teams）](https://github.com/CopilotKit/channels-sdk)
\| [React Native](https://github.com/CopilotKit/CopilotKit/tree/main/examples/v2/react-native/demo)
\| [OpenBot](https://docs.ag-ui.com/openbot.md)

加入 [Discord](https://discord.gg/Jd3FzfdJa8)，与 AG-UI 社区交流。


原文由开发者文档平台 [Mintlify](https://mintlify.com) 构建和托管。
