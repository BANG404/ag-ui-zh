# AG-UI 概览

# 智能体与用户交互协议（AG-UI）

AG-UI 是一种**开放、轻量、基于事件**的协议，规定了 AI 智能体如何连接面向用户的应用。

AG-UI 为用户应用与任意智能体后端提供通用的双向连接。

协议力求简单灵活，统一了智能体状态、界面意图和用户交互在模型或智能体运行时与前端应用之间的传递方式。开发者可以专注于应用需求，省去复杂的定制对接工作，更快交付可靠、易调试、易用的智能体功能。

![AG-UI 概览](https://mintcdn.com/tawkitai/p1KIIAcVU0goF39y/images/ag-ui-overview-with-partners.png?fit=max\&auto=format\&n=p1KIIAcVU0goF39y\&q=85\&s=62e8ee85a2e1623d1bfbbea76227ca99)

OpenBot<sup>™</sup>

***

## 智能体协议

> [!NOTE]
>
> **分不清 A2UI 和 AG-UI？** 两者名字相似，功能各异，搭配起来很实用。A2UI 是[生成式 UI 规范](https://docs.ag-ui.com/concepts/generative-ui-specs.md)，让智能体能交付界面组件。AG-UI 则是智能体与用户之间的交互协议，让智能体前端能连接任意智能体后端。[了解更多](https://copilotkit.ai/ag-ui-and-a2ui)

AG-UI 是三大开放[智能体协议](https://docs.ag-ui.com/agentic-protocols.md)之一。

| **层级** | **协议或示例** | **用途** |
| - | - | - |
| **智能体 ↔ 用户** | **AG-UI（智能体与用户交互协议）** | 基于事件的开放标准，连接智能体与用户应用，支持实时、多模态交互。 |
| **智能体 ↔ 工具与数据** | **MCP（模型上下文协议）** | Anthropic 发起的开放标准，让智能体安全连接外部工具、工作流和数据源。 |
| **智能体 ↔ 智能体** | **A2A（智能体间协议）** | Google 发起的开放标准，定义分布式系统中的智能体如何协调与分工。 |

***

## 基础能力与后续计划

**流式聊天**

实时传输词元和事件，让多轮会话及时响应，支持取消和恢复。

**多模态**

支持带类型的附件和实时媒体（文件、图片、音频、转写文本），提供语音、预览、标注和来源追踪功能。

**静态生成式 UI**

由应用控制，将模型输出渲染为稳定且类型明确的组件。

**声明式生成式 UI**

精简的声明式语言为界面提供约束，也保留扩展空间。智能体提出组件树和约束，应用负责验证与挂载。

**共享状态**

支持只读和读写模式。智能体与应用共享带类型的存储，通过事件溯源、流式差异更新和冲突解决实现快速协作。

**思考步骤**

从追踪记录和工具事件中呈现中间推理过程，不展示原始思维链。

**前端工具调用**

智能体将操作交给前端执行并接收结果，双向传递均有类型定义。

**后端工具渲染**

在应用和聊天中呈现后端工具的输出，并将副作用作为独立事件发送。

**中断与人工介入**

用户可在流程中暂停、批准、编辑、重试或上报，状态会保留。

**子智能体与组合**

支持嵌套委派，可限定状态作用域、追踪任务并取消执行。

**引导智能体**

根据用户实时输入动态调整执行方向，引导智能体的行为和最终结果。

**流式工具输出**

流式传输工具结果和日志，让界面实时呈现耗时操作的效果。

**自定义事件**

为协议尚未涵盖的需求提供灵活的数据交换方式。

***

## 为什么智能体应用需要 AG-UI

过去的前后端开发大多采用简单的请求与响应模式。客户端发出请求，服务端返回数据，客户端渲染数据，一次交互就结束了。智能体应用打破了这一模式。

#### 面向用户的智能体有哪些需求

智能体也是软件，但以下特点让传统 REST 或 GraphQL API 难以满足需求。

* 智能体会**长时间运行**，以**流式方式**输出中间结果，往往跨越多轮会话。
* 智能体的行为具有**不确定性**，对应用界面的控制也可能**无法预判**。
* 智能体同时处理**结构化和非结构化输入输出**，例如文本、语音、工具调用和状态更新。
* 智能体需要用户可参与的**组合能力**，比如调用子智能体，甚至递归调用。
* 还有更多需求……

AG-UI 通过事件实现智能体前后端的动态通信。它在 HTTP、WebSocket 等 Web 基础协议之上提供抽象层，让传统客户端与服务器架构能够适应 AI 智能体动态、有状态的交互方式。

***

## AG-UI 实例演示

<video width="100%" height="auto" autoPlay muted loop controls>
  <source src="https://mintcdn.com/tawkitai/3646SYYoMG8sZMDf/videos/Dojo-overview.mp4?fit=max&auto=format&n=3646SYYoMG8sZMDf&q=85&s=0b26be27024fa21fcadace432f310d64" type="video/mp4" />

  你的浏览器不支持播放此视频。
</video>

在 [AG-UI Dojo](https://dojo.ag-ui.com/) 中选择框架，即可查看各项功能的演示应用、预览、源码和分步指南。

***

## 支持的集成

AG-UI 源自 CopilotKit 最初与 LangChain 和 CrewAI 的**合作**，将广受欢迎的智能体与用户交互基础设施带给更广泛的智能体生态。

**第一方**指内置 AG-UI 并提供使用文档的平台。

### 直连大语言模型

| 框架 | 状态 | AG-UI 资源 |
| :- | - | - |
| 直连大语言模型 | 已支持 | [文档](https://docs.copilotkit.ai/direct-to-llm) |

### 智能体框架 · 合作伙伴

| 框架 | 状态 | AG-UI 资源 |
| :- | - | - |
| [LangChain](https://www.langchain.com/langgraph) | 已支持 | [文档](https://docs.copilotkit.ai/langgraph/), [演示](https://dojo.ag-ui.com/langgraph-fastapi/feature/shared_state) |
| [CrewAI](https://crewai.com/) | 已支持 | [文档](https://docs.copilotkit.ai/crewai-flows), [演示](https://dojo.ag-ui.com/crewai/feature/shared_state) |

### 智能体框架 · 第一方

| 框架 | 状态 | AG-UI 资源 |
| :- | - | - |
| [Microsoft Agent Framework](https://azure.microsoft.com/en-us/blog/introducing-microsoft-agent-framework/) | 已支持 | [文档](https://docs.copilotkit.ai/microsoft-agent-framework), [演示](https://dojo.ag-ui.com/microsoft-agent-framework-dotnet/feature/shared_state) |
| [Google ADK](https://google.github.io/adk-docs/get-started/) | 已支持 | [文档](https://docs.copilotkit.ai/adk), [演示](https://dojo.ag-ui.com/adk-middleware/feature/shared_state?openCopilot=true) |
| [Google ADK (JavaScript)](https://adk.dev/get-started/typescript/) | 已支持 | [快速入门](https://docs.ag-ui.com/integrations/google-adk-js.md), [演示](https://dojo.ag-ui.com/adk-js/feature/agentic_chat?openCopilot=true) |
| [Google Antigravity](https://github.com/google-antigravity/antigravity-sdk-python) | 已支持 | [文档](https://docs.copilotkit.ai/google-antigravity), [演示](https://dojo.ag-ui.com/antigravity/feature/shared_state) |
| [AWS Strands Agents](https://github.com/strands-agents/sdk-python) | 已支持 | [文档](https://docs.copilotkit.ai/aws-strands), [演示](https://dojo.ag-ui.com/aws-strands/feature/shared_state) |
| [AWS Bedrock AgentCore](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/runtime-agui-protocol-contract.html) | 已支持 | [文档](https://github.com/awslabs/fullstack-solution-template-for-agentcore) |
| [Mastra](https://mastra.ai/) | 已支持 | [文档](https://docs.copilotkit.ai/mastra/), [演示](https://dojo.ag-ui.com/mastra/feature/tool_based_generative_ui) |
| [Pydantic AI](https://github.com/pydantic/pydantic-ai) | 已支持 | [文档](https://docs.copilotkit.ai/pydantic-ai/), [演示](https://dojo.ag-ui.com/pydantic-ai/feature/shared_state) |
| [Agno](https://github.com/agno-agi/agno) | 已支持 | [文档](https://docs.copilotkit.ai/agno/), [演示](https://dojo.ag-ui.com/agno/feature/tool_based_generative_ui) |
| [LlamaIndex](https://github.com/run-llama/llama_index) | 已支持 | [文档](https://docs.copilotkit.ai/llamaindex/), [演示](https://dojo.ag-ui.com/llamaindex/feature/shared_state) |
| [AG2](https://ag2.ai/) | 已支持 | [文档](https://docs.copilotkit.ai/ag2/) [演示](https://dojo.ag-ui.com/ag2/feature/shared_state) |
| [AWS Bedrock Agents](https://aws.amazon.com/bedrock/agents/) | 开发中 | – |

### 智能体框架 · 社区

| 框架 | 状态 | AG-UI 资源 |
| :- | - | - |
| [Claude Agent SDK](https://github.com/ag-ui-protocol/ag-ui/tree/main/integrations/claude-agent-sdk) | 已支持 | [演示](https://dojo.ag-ui.com/claude-agent-sdk-python/feature/shared_state) |
| [Claude Managed Agents SDK](https://platform.claude.com/docs/en/managed-agents/overview) | 已支持 | [集成](https://github.com/ag-ui-protocol/ag-ui/tree/main/integrations/claude-managed-agents), [演示](https://dojo.ag-ui.com/claude-managed-agents-python/feature/tool_based_generative_ui) |
| [Langroid](https://github.com/ag-ui-protocol/ag-ui/tree/main/integrations/langroid) | 已支持 | [演示](https://dojo.ag-ui.com/langroid/feature/shared_state) |
| [Omnara](https://omnara.com) | 已支持 | [快速入门](https://docs.ag-ui.com/integrations/omnara), [集成](https://github.com/ag-ui-protocol/ag-ui/tree/main/integrations/community/omnara/typescript), [演示](https://dojo.ag-ui.com/omnara/feature/tool_based_generative_ui) |
| [OpenAI Agents SDK](https://openai.github.io/openai-agents-python/) | 已支持 | [集成](https://github.com/ag-ui-protocol/ag-ui/tree/main/integrations/openai-agents), [演示](https://dojo.ag-ui.com/openai-agents-python/feature/tool_based_generative_ui) |
| [Cloudflare Agents](https://developers.cloudflare.com/agents/) | 已支持 | [集成](https://github.com/ag-ui-protocol/ag-ui/tree/main/integrations/community/cloudflare-agents) |

### 智能体交互协议

| 协议 | 状态 | AG-UI 资源 | 集成方式 |
| :- | - | - | - |
| [A2A Middleware](https://a2a-protocol.org/) | 已支持 | [文档](https://docs.copilotkit.ai/a2a-protocol) | 合作伙伴 |

### 基础设施与部署

| 平台 | 状态 | AG-UI 资源 | 集成方式 |
| :- | - | - | - |
| [Amazon Bedrock AgentCore](https://aws.amazon.com/bedrock/agentcore/) | 已支持 | [文档](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/runtime-agui.html) | 第一方 |

### 规范与标准

| 框架 | 状态 | AG-UI 资源 |
| :- | - | - |
| [Oracle Agent Spec](http://oracle.github.io/agent-spec/) | 已支持 | [文档](https://go.copilotkit.ai/copilotkit-oracle-docs), [演示](https://dojo.ag-ui.com/agent-spec-langgraph/feature/tool_based_generative_ui) |

### 生成式 UI

| 框架 | 状态 | AG-UI 资源 |
| :- | - | - |
| [A2UI](https://github.com/google/A2UI) | 已支持 | [文档](https://docs.ag-ui.com/concepts/generative-ui-specs.md) |
| [MCP Apps](https://blog.modelcontextprotocol.io/posts/2025-11-21-mcp-apps/) | 已支持 | [文档](https://docs.copilotkit.ai/generative-ui-specs/mcp-apps) |

### SDK

| SDK | 状态 | AG-UI 资源 | 集成方式 |
| :- | - | - | - |
| [Kotlin]() | 已支持 | [入门指南](https://github.com/ag-ui-protocol/ag-ui/blob/main/docs/sdk/kotlin/overview.mdx) | 社区 |
| [Golang]() | 已支持 | [入门指南](https://github.com/ag-ui-protocol/ag-ui/blob/main/docs/sdk/go/overview.mdx) | 社区 |
| [Dart]() | 已支持 | [入门指南](https://github.com/ag-ui-protocol/ag-ui/tree/main/sdks/community/dart) | 社区 |
| [Java]() | 已支持 | [入门指南](https://github.com/ag-ui-protocol/ag-ui/blob/main/docs/sdk/java/overview.mdx) | 社区 |
| [Rust]() | 已支持 | [入门指南](https://github.com/ag-ui-protocol/ag-ui/tree/main/sdks/community/rust/crates/ag-ui-client) | 社区 |
| [Ruby]() | 已支持 | [入门指南](https://github.com/ag-ui-protocol/ag-ui/tree/main/sdks/community/ruby) | 社区 |
| [C++]() | 已支持 | [GitHub 源码](https://github.com/ag-ui-protocol/ag-ui/tree/main/sdks/community/c%2B%2B) | 社区 |
| [.NET]() | 已支持 | [入门指南](https://github.com/ag-ui-protocol/ag-ui/tree/main/sdks/dotnet/samples/GettingStarted) | 社区 |
| [Nim]() | 开发中 | [PR](https://github.com/ag-ui-protocol/ag-ui/pull/29) | 社区 |
| [Flowise]() | 开发中 | [GitHub 源码](https://github.com/ag-ui-protocol/ag-ui/issues/367) | 社区 |
| [Langflow]() | 开发中 | [GitHub 源码](https://github.com/ag-ui-protocol/ag-ui/issues/366) | 社区 |

### 客户端

| 客户端 | 状态 | AG-UI 资源 | 集成方式 |
| :- | - | - | - |
| [CopilotKit](https://github.com/CopilotKit/CopilotKit) | 已支持 | [入门指南](https://docs.copilotkit.ai/direct-to-llm/guides/quickstart) | 第一方 |
| [终端 + 智能体]() | 已支持 | [入门指南](https://docs.ag-ui.com/quickstart/clients.md) | 社区 |
| 聊天平台 (Slack, Microsoft Teams) | 已支持 | [Channels SDK](https://github.com/CopilotKit/channels-sdk), [OpenTag 示例](https://github.com/CopilotKit/OpenTag) | 第一方 |
| [React Native](https://reactnative.dev/) | 已支持 | [示例](https://github.com/CopilotKit/CopilotKit/tree/main/examples/v2/react-native/demo) | 第一方 |
| [OpenBot](https://docs.ag-ui.com/openbot.md) | 已支持 | [入门指南](https://docs.ag-ui.com/openbot.md), [源码](https://github.com/CopilotKit/OpenBot) | 第一方 |

AG-UI 客户端可以是终端、移动应用或聊天平台。协议定义的是事件流，对渲染环境没有限制。

任何人都可以基于 AG-UI 构建聊天平台客户端。[Channels SDK](https://github.com/CopilotKit/channels-sdk) 是一种实现，[OpenTag](https://github.com/CopilotKit/OpenTag) 则是基于它构建的完整应用。它通过 AG-UI 将 Python LangGraph 智能体接入 Slack 和 Microsoft Teams。应用自行托管智能体及其运行时，平台凭据和消息投递由托管服务 CopilotKit Intelligence 负责，这项服务独立于协议。

[OpenBot](https://docs.ag-ui.com/openbot.md) 是协议客户端一侧的完整应用。它为 AI 同事提供开放的工作空间，可连接任何 AG-UI 智能体端点。每位 AI 同事都可以有独立的计算机、浏览器、文件和工具。系统在执行每个操作前都会检查部署策略。详见 [OpenBot](https://docs.ag-ui.com/openbot.md)。

***

## 快速入门

选择适合你的开发路径。

> [card] [构建智能体应用](https://docs.ag-ui.com/quickstart/applications.md)
>
> 使用兼容 AG-UI 的智能体驱动应用。

> [card] [开发新的 AG-UI 集成](https://docs.ag-ui.com/quickstart/introduction.md)
>
> 接入新的智能体框架、内部自研方案，或直接使用 AG-UI，无需引入框架。

> [card] [构建兼容 AG-UI 的客户端](https://docs.ag-ui.com/quickstart/clients.md)
>
> 为兼容 AG-UI 的智能体构建网页、移动端、Slack 或即时通信客户端。

## 深入了解 AG-UI

进一步了解 AG-UI 的核心概念和能力。

> [card] [核心架构](https://docs.ag-ui.com/concepts/architecture.md)
>
> 了解 AG-UI 如何连接智能体、协议与前端。

> [card] [事件](https://docs.ag-ui.com/concepts/events.md)
>
> 了解 AG-UI 的事件驱动协议。

## 资源

以下指南、工具和集成涵盖从实际开发流程到调试技巧的各个方面，帮助你构建、优化和扩展 AG-UI 实现。

> [card] [使用 Cursor 开发](https://docs.ag-ui.com/tutorials/cursor.md)
>
> 用 Cursor 加快 AG-UI 开发。

> [card] [AG-UI 故障排查](https://docs.ag-ui.com/tutorials/debugging.md)
>
> 解决开发 AG-UI 服务端和客户端时的常见问题。

## 参与贡献

想参与贡献？请阅读[贡献指南](https://docs.ag-ui.com/development/contributing.md)，了解如何改进 AG-UI。

## 支持与反馈

你可以通过以下渠道寻求帮助或提供反馈。

* 对于 AG-UI 规范、SDK 或文档等开源项目的错误报告和功能请求，请[提交 GitHub 议题](https://github.com/ag-ui-protocol/ag-ui/issues)。
* 想讨论 AG-UI 或提问，请加入 [Discord 社区](https://discord.gg/Jd3FzfdJa8)。
* 如需生产架构或实施方面的帮助，请参阅[生产环境支持](https://docs.ag-ui.com/talk-to-us.md)。


原文由开发者文档平台 [Mintlify](https://mintlify.com) 构建和托管。
