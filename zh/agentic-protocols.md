# MCP、A2A 与 AG-UI

> 了解 AG-UI 如何与 MCP、A2A 互补协作

## 智能体协议

智能体生态正围绕一组相互补充的开放协议迅速成形。每个协议负责不同的交互层，AG-UI 已成为 AI 协议体系的第三大支柱。

![AI 协议栈](https://mintcdn.com/tawkitai/p1KIIAcVU0goF39y/images/ai-protocol-stack.png?fit=max\&auto=format\&n=p1KIIAcVU0goF39y\&q=85\&s=934df9d29866b7e61d3f95a650cf456a)

应用可以通过 **AG-UI**、**MCP** 和 **A2A** 直接连接智能体。

* **MCP**（模型上下文协议）连接智能体与工具和上下文。工具本身也开始具备智能体能力。
* **A2A**（智能体间协议）连接不同的智能体。
* **AG-UI**（智能体与用户交互协议）通过面向用户的应用连接智能体与用户。

  可以把 AG-UI 看作一个**功能齐全的综合协议**。它的设计源于开发者构建一流智能体应用时遇到的实际需求。

三种协议各有技术目标，又相互补充。同一个智能体可以同时使用三者，实际应用中也经常如此。

## AG-UI 与 MCP、A2A 的握手

AG-UI 贡献者最近加入了握手机制。AG-UI 可以通过 MCP 和 A2A 代理智能体，客户端应用和库因而能无缝使用支持这两种协议的智能体。

AG-UI 的目标是支持现代智能体应用需要的全部基础能力。

## 生成式 UI 规范

近期发布的多项[生成式 UI 规范](https://docs.ag-ui.com/concepts/generative-ui-specs.md)（包括 MCP-UI、Open JSON UI 和 A2UI）允许智能体通过交互协议交付界面组件。AG-UI 兼容这些规范。详见[生成式 UI 规范](https://docs.ag-ui.com/concepts/generative-ui-specs.md)。


原文由开发者文档平台 [Mintlify](https://mintlify.com) 构建和托管。
