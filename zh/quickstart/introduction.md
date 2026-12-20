# 简介

> 了解如何开始构建 AG-UI 集成

<video src="https://copilotkit-public-assets.s3.us-east-1.amazonaws.com/docs/ag-ui/ag-ui-animation-simple.mp4" autoPlay playsInline muted />

# 什么是集成？

AG-UI 集成让智能体能够使用 AG-UI 协议，与任何兼容 AG-UI 的客户端应用配合工作，例如聊天界面、智能助手或自定义 AI 工具。

可以把它想象成给智能体配了一个通用翻译器。只需实现一次 AG-UI，就能对接所有兼容的应用，无需为每种客户端单独构建 API。

集成 AG-UI 的智能体支持以下功能。

* **流式响应**。在生成文本的同时实时展示
* **调用客户端工具**。使用客户端定义的函数和服务
* **共享状态**。智能体的状态可双向共享
* **跨客户端运行**。与任何兼容 AG-UI 的客户端应用集成
* **更多功能**请参阅[完整规范](https://docs.ag-ui.com/concepts/events.md)。

### 何时需要自行集成？

如果在[集成页面](https://docs.ag-ui.com/integrations.md)没有找到所需集成，就需要自行实现。下文提供了几份指南。

若要使用 LangGraph、CrewAI 或 Mastra 等现有集成，则可以跳过这一步，直接[构建应用](https://docs.ag-ui.com/quickstart/applications.md)。

# 集成类型

如果确定需要自行集成，主要有**两种方式**实现 AG-UI 集成。

> [card] [服务器实现](https://docs.ag-ui.com/quickstart/server.md)
>
> **直接从智能体**或服务器发送 AG-UI 事件。

> [card] [中间件实现](https://docs.ag-ui.com/quickstart/middleware.md)
>
> 将**现有协议**和应用转换为 AG-UI 事件。

### 何时使用服务器实现

服务器实现支持直接从智能体或服务器发送 AG-UI 事件。若你没有使用智能体框架，或尚未为自己的框架创建协议，建议从这里入手。

服务器实现也适用于以下场景。

* 从零构建**新的智能体框架**
* 需要**充分控制**发送哪些事件及其发送方式
* 将智能体作为**独立 API** 对外提供

### 何时使用中间件实现

中间件方式较为灵活。它将现有协议和应用转换为 AG-UI 事件，把现有系统连接到 AG-UI。

中间件适用于以下情况。

* 需要将**现有协议或 API** 转换为**通用格式**
* 需要在**现有系统或框架**的约束下工作
* **无法直接控制**智能体框架或系统


本文档使用开发者文档平台 [Mintlify](https://mintlify.com) 构建并托管。