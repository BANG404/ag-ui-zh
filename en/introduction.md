# AG-UI Overview

# The Agent–User Interaction (AG-UI) Protocol

AG-UI is an **open**, **lightweight**, **event-based** protocol that standardizes how AI agents connect to user-facing applications.

AG-UI is designed to be the general-purpose, bi-directional connection between a user-facing application and any agentic backend.

Built for simplicity and flexibility, it standardizes how agent state, UI intents, and user interactions flow between your model/agent runtime and user-facing frontend applications—to allow application developers to ship reliable, debuggable, user‑friendly agentic features fast while focusing on application needs and avoiding complex ad-hoc wiring.

![AG-UI Overview](https://mintcdn.com/tawkitai/p1KIIAcVU0goF39y/images/ag-ui-overview-with-partners.png?fit=max\&auto=format\&n=p1KIIAcVU0goF39y\&q=85\&s=62e8ee85a2e1623d1bfbbea76227ca99)

OpenBot<sup>™</sup>

***

## Agentic Protocols

> [!NOTE]
>
> **Confused about "A2UI" and "AG-UI"?**  That's understandable!  Despite the naming similarities, they are quite different and work well together.  A2UI is a [generative UI specification](https://docs.ag-ui.com/concepts/generative-ui-specs.md) - allowing agents to deliver UI widgets, where AG-UI is the Agent↔User Interaction protocol - which connects an agentic frontend to any agentic backend.  [Learn more](https://copilotkit.ai/ag-ui-and-a2ui)

AG-UI is one of three prominent open [agentic protocols](https://docs.ag-ui.com/agentic-protocols.md).

| **Layer** | **Protocol / Example** | **Purpose** |
| - | - | - |
| **Agent ↔ User Interaction** | **AG-UI (Agent–User Interaction Protocol)** | The open, event-based standard that connects agents to user-facing applications — enabling real-time, multimodal, interactive experiences. |
| **Agent ↔ Tools & Data** | **MCP (Model Context Protocol)** | Open standard (originated by Anthropic) that lets agents securely connect to external systems — tools, workflows, and data sources. |
| **Agent ↔ Agent** | **A2A (Agent to Agent)** | Open standard (originated by Google) which defines how agents coordinate and share work across distributed agentic systems. |

***

## Building blocks (today & upcoming)

Streaming chat

Live token and event streaming for responsive multi turn sessions, with cancel and resume.

Multimodality

Typed attachments and real time media (files, images, audio, transcripts); supports voice, previews, annotations, provenance.

Generative UI, static

Render model output as stable, typed components under app control.

Generative UI, declarative

Small declarative language for constrained yet open-ended agent UIs; agents propose trees and constraints, the app validates and mounts.

Shared state

(Read-only & read-write). Typed store shared between agent and app, with streamed event-sourced diffs and conflict resolution for snappy collaboration.

Thinking steps

Visualize intermediate reasoning from traces and tool events; no raw chain of thought.

Frontend tool calls

Typed handoffs from agent to frontend-executed actions, and back.

Backend tool rendering

Visualize backend tool outputs in app and chat, emit side effects as first-class events.

Interrupts (human in the loop)

Pause, approve, edit, retry, or escalate mid flow without losing state.

Sub-agents and composition

Nested delegation with scoped state, tracing, and cancellation.

Agent steering

Dynamically redirect agent execution with real-time user input to guide behavior and outcomes.

Tool output streaming

Stream tool results and logs so UIs can render long-running effects in real time.

Custom events

Open-ended data exchange for needs not covered by the protocol.

***

## Why Agentic Apps need AG-UI

Agentic applications break the simple request/response model that dominated frontend-backend development in the pre-agentic era: a client makes a request, the server returns data, the client renders it, and the interaction ends.

#### The requirements of user‑facing agents

While agents are just software, they exhibit characteristics that make them challenging to serve behind traditional REST/GraphQL APIs:

* Agents are **long‑running** and **stream** intermediate work—often across multi‑turn sessions.
* Agents are **nondeterministic** and can **control application UI nondeterministically**.
* Agents simultanously mix **structured + unstructured IO** (e.g. text & voice, alongside tool calls and state updates).
* Agents need user-interactive **composition**: e.g. they may call sub‑agents, often recursively.
* And more...

AG-UI is an event-based protocol that enables dynamic communication between agentic frontends and backends. It builds on top of the foundational protocols of the web (HTTP, WebSockets) as an abstraction layer designed for the agentic age—bridging the gap between traditional client-server architectures and the dynamic, stateful nature of AI agents.

***

## AG-UI in Action

<video width="100%" height="auto" autoPlay muted loop controls>
  <source src="https://mintcdn.com/tawkitai/3646SYYoMG8sZMDf/videos/Dojo-overview.mp4?fit=max&auto=format&n=3646SYYoMG8sZMDf&q=85&s=0b26be27024fa21fcadace432f310d64" type="video/mp4" />

  Your browser does not support the video tag.
</video>

You can see demo apps of the AG-UI features with the framework of your choice, with preview, code, and walkthrough docs in the [AG-UI Dojo](https://dojo.ag-ui.com/)

***

## Supported Integrations

AG-UI was born from CopilotKit's initial **partnership** with LangChain and CrewAI - and brings the incredibly popular agent-user-interactivity infrastructure to the wider agentic ecosystem.

**1st party** = the platforms that have AG‑UI built in and provide documentation for guidance.

### Direct to LLM

| Framework | Status | AG-UI Resources |
| :- | - | - |
| Direct to LLM | Supported | [Docs](https://docs.copilotkit.ai/direct-to-llm) |

### Agent Framework - Partnerships

| Framework | Status | AG-UI Resources |
| :- | - | - |
| [LangChain](https://www.langchain.com/langgraph) | Supported | [Docs](https://docs.copilotkit.ai/langgraph/), [Demos](https://dojo.ag-ui.com/langgraph-fastapi/feature/shared_state) |
| [CrewAI](https://crewai.com/) | Supported | [Docs](https://docs.copilotkit.ai/crewai-flows), [Demos](https://dojo.ag-ui.com/crewai/feature/shared_state) |

### Agent Framework - 1st Party

| Framework | Status | AG-UI Resources |
| :- | - | - |
| [Microsoft Agent Framework](https://azure.microsoft.com/en-us/blog/introducing-microsoft-agent-framework/) | Supported | [Docs](https://docs.copilotkit.ai/microsoft-agent-framework), [Demos](https://dojo.ag-ui.com/microsoft-agent-framework-dotnet/feature/shared_state) |
| [Google ADK](https://google.github.io/adk-docs/get-started/) | Supported | [Docs](https://docs.copilotkit.ai/adk), [Demos](https://dojo.ag-ui.com/adk-middleware/feature/shared_state?openCopilot=true) |
| [Google ADK (JavaScript)](https://adk.dev/get-started/typescript/) | Supported | [Quickstart](https://docs.ag-ui.com/integrations/google-adk-js.md), [Demos](https://dojo.ag-ui.com/adk-js/feature/agentic_chat?openCopilot=true) |
| [Google Antigravity](https://github.com/google-antigravity/antigravity-sdk-python) | Supported | [Docs](https://docs.copilotkit.ai/google-antigravity), [Demos](https://dojo.ag-ui.com/antigravity/feature/shared_state) |
| [AWS Strands Agents](https://github.com/strands-agents/sdk-python) | Supported | [Docs](https://docs.copilotkit.ai/aws-strands), [Demos](https://dojo.ag-ui.com/aws-strands/feature/shared_state) |
| [AWS Bedrock AgentCore](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/runtime-agui-protocol-contract.html) | Supported | [Docs](https://github.com/awslabs/fullstack-solution-template-for-agentcore) |
| [Mastra](https://mastra.ai/) | Supported | [Docs](https://docs.copilotkit.ai/mastra/), [Demos](https://dojo.ag-ui.com/mastra/feature/tool_based_generative_ui) |
| [Pydantic AI](https://github.com/pydantic/pydantic-ai) | Supported | [Docs](https://docs.copilotkit.ai/pydantic-ai/), [Demos](https://dojo.ag-ui.com/pydantic-ai/feature/shared_state) |
| [Agno](https://github.com/agno-agi/agno) | Supported | [Docs](https://docs.copilotkit.ai/agno/), [Demos](https://dojo.ag-ui.com/agno/feature/tool_based_generative_ui) |
| [LlamaIndex](https://github.com/run-llama/llama_index) | Supported | [Docs](https://docs.copilotkit.ai/llamaindex/), [Demos](https://dojo.ag-ui.com/llamaindex/feature/shared_state) |
| [AG2](https://ag2.ai/) | Supported | [Docs](https://docs.copilotkit.ai/ag2/) [Demos](https://dojo.ag-ui.com/ag2/feature/shared_state) |
| [AWS Bedrock Agents](https://aws.amazon.com/bedrock/agents/) | In Progress | – |

### Agent Framework - Community

| Framework | Status | AG-UI Resources |
| :- | - | - |
| [Claude Agent SDK](https://github.com/ag-ui-protocol/ag-ui/tree/main/integrations/claude-agent-sdk) | Supported | [Demos](https://dojo.ag-ui.com/claude-agent-sdk-python/feature/shared_state) |
| [Claude Managed Agents SDK](https://platform.claude.com/docs/en/managed-agents/overview) | Supported | [Integration](https://github.com/ag-ui-protocol/ag-ui/tree/main/integrations/claude-managed-agents), [Demos](https://dojo.ag-ui.com/claude-managed-agents-python/feature/tool_based_generative_ui) |
| [Langroid](https://github.com/ag-ui-protocol/ag-ui/tree/main/integrations/langroid) | Supported | [Demos](https://dojo.ag-ui.com/langroid/feature/shared_state) |
| [Omnara](https://omnara.com) | Supported | [Quickstart](https://docs.ag-ui.com/integrations/omnara), [Integration](https://github.com/ag-ui-protocol/ag-ui/tree/main/integrations/community/omnara/typescript), [Demos](https://dojo.ag-ui.com/omnara/feature/tool_based_generative_ui) |
| [OpenAI Agents SDK](https://openai.github.io/openai-agents-python/) | Supported | [Integration](https://github.com/ag-ui-protocol/ag-ui/tree/main/integrations/openai-agents), [Demos](https://dojo.ag-ui.com/openai-agents-python/feature/tool_based_generative_ui) |
| [Cloudflare Agents](https://developers.cloudflare.com/agents/) | Supported | [Integration](https://github.com/ag-ui-protocol/ag-ui/tree/main/integrations/community/cloudflare-agents) |

### Agent Interaction Protocols

| Protocol | Status | AG-UI Resources | Integrations |
| :- | - | - | - |
| [A2A Middleware](https://a2a-protocol.org/) | Supported | [Docs](https://docs.copilotkit.ai/a2a-protocol) | Partnership |

### Infrastructure / Deployment

| Platform | Status | AG-UI Resources | Integrations |
| :- | - | - | - |
| [Amazon Bedrock AgentCore](https://aws.amazon.com/bedrock/agentcore/) | Supported | [Docs](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/runtime-agui.html) | 1st Party |

### Specification (standard)

| Framework | Status | AG-UI Resources |
| :- | - | - |
| [Oracle Agent Spec](http://oracle.github.io/agent-spec/) | Supported | [Docs](https://go.copilotkit.ai/copilotkit-oracle-docs), [Demos](https://dojo.ag-ui.com/agent-spec-langgraph/feature/tool_based_generative_ui) |

### Generative UI

| Framework | Status | AG-UI Resources |
| :- | - | - |
| [A2UI](https://github.com/google/A2UI) | Supported | [Docs](https://docs.ag-ui.com/concepts/generative-ui-specs.md) |
| [MCP Apps](https://blog.modelcontextprotocol.io/posts/2025-11-21-mcp-apps/) | Supported | [Docs](https://docs.copilotkit.ai/generative-ui-specs/mcp-apps) |

### SDKs

| SDK | Status | AG-UI Resources | Integrations |
| :- | - | - | - |
| [Kotlin]() | Supported | [Getting Started](https://github.com/ag-ui-protocol/ag-ui/blob/main/docs/sdk/kotlin/overview.mdx) | Community |
| [Golang]() | Supported | [Getting Started](https://github.com/ag-ui-protocol/ag-ui/blob/main/docs/sdk/go/overview.mdx) | Community |
| [Dart]() | Supported | [Getting Started](https://github.com/ag-ui-protocol/ag-ui/tree/main/sdks/community/dart) | Community |
| [Java]() | Supported | [Getting Started](https://github.com/ag-ui-protocol/ag-ui/blob/main/docs/sdk/java/overview.mdx) | Community |
| [Rust]() | Supported | [Getting Started](https://github.com/ag-ui-protocol/ag-ui/tree/main/sdks/community/rust/crates/ag-ui-client) | Community |
| [Ruby]() | Supported | [Getting Started](https://github.com/ag-ui-protocol/ag-ui/tree/main/sdks/community/ruby) | Community |
| [C++]() | Supported | [GitHub Source](https://github.com/ag-ui-protocol/ag-ui/tree/main/sdks/community/c%2B%2B) | Community |
| [.NET]() | Supported | [Getting Started](https://github.com/ag-ui-protocol/ag-ui/tree/main/sdks/dotnet/samples/GettingStarted) | Community |
| [Nim]() | In Progress | [PR](https://github.com/ag-ui-protocol/ag-ui/pull/29) | Community |
| [Flowise]() | In Progress | [GitHub Source](https://github.com/ag-ui-protocol/ag-ui/issues/367) | Community |
| [Langflow]() | In Progress | [GitHub Source](https://github.com/ag-ui-protocol/ag-ui/issues/366) | Community |

### Clients

| Client | Status | AG-UI Resources | Integrations |
| :- | - | - | - |
| [CopilotKit](https://github.com/CopilotKit/CopilotKit) | Supported | [Getting Started](https://docs.copilotkit.ai/direct-to-llm/guides/quickstart) | 1st Party |
| [Terminal + Agent]() | Supported | [Getting Started](https://docs.ag-ui.com/quickstart/clients.md) | Community |
| Chat platforms (Slack, Microsoft Teams) | Supported | [Channels SDK](https://github.com/CopilotKit/channels-sdk), [OpenTag example](https://github.com/CopilotKit/OpenTag) | 1st Party |
| [React Native](https://reactnative.dev/) | Supported | [Example](https://github.com/CopilotKit/CopilotKit/tree/main/examples/v2/react-native/demo) | 1st Party |
| [OpenBot](https://docs.ag-ui.com/openbot.md) | Supported | [Getting Started](https://docs.ag-ui.com/openbot.md), [Source](https://github.com/CopilotKit/OpenBot) | 1st Party |

An AG-UI client does not have to be a web application. The protocol describes an
event stream rather than a rendering target, so a terminal, a mobile app, or a
chat platform can each act as a client.

A chat-platform client is something anyone can build against AG-UI. The
[Channels SDK](https://github.com/CopilotKit/channels-sdk) is one implementation
of it, and [OpenTag](https://github.com/CopilotKit/OpenTag)
is a complete application built on it: a Python LangGraph agent served over AG-UI
into Slack and Microsoft Teams. In that application the agent and its runtime are
self-hosted, while platform credentials and message delivery are handled by
CopilotKit Intelligence — a hosted service, not part of the protocol.

[OpenBot](https://docs.ag-ui.com/openbot.md) is a complete application on the client side of the
protocol: an open agent workspace for AI coworkers that connects to any AG-UI
agent endpoint. Each coworker can get a computer of its own, with a browser,
files and tools, and every action it takes is checked against the deployment's
policy before it runs. See [OpenBot](https://docs.ag-ui.com/openbot.md).

***

## Quick Start

Choose the path that fits your needs:

> [card] [Build agentic applications](https://docs.ag-ui.com/quickstart/applications.md)
>
> Build agentic applications powered by AG-UI compatible agents.

> [card] [Build new AG-UI integrations](https://docs.ag-ui.com/quickstart/introduction.md)
>
> Build integrations for new agent frameworks, custom in-house solutions, or use AG-UI without any agent framework.

> [card] [Build AG-UI compatible clients](https://docs.ag-ui.com/quickstart/clients.md)
>
> Build new clients for AG-UI-compatible agents (web, mobile, slack, messaging, etc.)

## Explore AG-UI

Dive deeper into AG-UI's core concepts and capabilities:

> [card] [Core architecture](https://docs.ag-ui.com/concepts/architecture.md)
>
> Understand how AG-UI connects agents, protocols, and frontends

> [card] [Events](https://docs.ag-ui.com/concepts/events.md)
>
> Learn about AG-UI's event-driven protocol

## Resources

Explore guides, tools, and integrations to help you build, optimize, and extend
your AG-UI implementation. These resources cover everything from practical
development workflows to debugging techniques.

> [card] [Developing with Cursor](https://docs.ag-ui.com/tutorials/cursor.md)
>
> Use Cursor to build AG-UI implementations faster

> [card] [Troubleshooting AG-UI](https://docs.ag-ui.com/tutorials/debugging.md)
>
> Fix common issues when working with AG-UI servers and clients

## Contributing

Want to contribute? Check out our
[Contributing Guide](https://docs.ag-ui.com/development/contributing.md) to learn how you can help
improve AG-UI.

## Support and Feedback

Here's how to get help or provide feedback:

* For bug reports and feature requests related to the AG-UI specification, SDKs,
  or documentation (open source), please
  [create a GitHub issue](https://github.com/ag-ui-protocol/ag-ui/issues)
* For discussions or Q\&A about AG-UI, please join the
  [Discord community](https://discord.gg/Jd3FzfdJa8)
* For production architecture or implementation help, see
  [Production support](https://docs.ag-ui.com/talk-to-us.md)


This documentation is built and hosted on [Mintlify](https://mintlify.com), a developer documentation platform.