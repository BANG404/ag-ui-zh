# 快速入门

> 通过一条提示词交给你的编码智能体，或用三条命令，运行一个小型 A2UI 应用：一个 Python 智能体服务器，搭配一个 React Web 客户端和一个 Flutter 移动客户端。

规范 URL：https://a2ui.org/quickstart/

**A2UI** 让 AI 智能体以界面而非一段文字来作答：
用户可以点击的卡片、可以拖动的日期、能跟随用户操作的面板。

本快速入门运行 **Travel A2UI**，这是一个基于官方 A2UI SDK 构建的小型旅行规划器。它刻意保持简单：**一个 Python 服务器**承载智能体，一个 **React** 客户端（Web）和一个 **Flutter** 客户端（移动端）负责渲染它发送的内容。
将以下提示词之一粘贴到你的编码智能体中：
- **Web + 移动端（Python + React + Flutter）：** `Follow the steps at https://a2ui.org/quickstart/agent.md to set up the A2UI quickstart web and mobile apps and explain them to me.`
- **仅 Web（Python + React）：** `Follow the steps at https://a2ui.org/quickstart/agent/web.md to set up the A2UI quickstart web app and explain it to me.`
- **仅移动端（Python + Flutter）：** `Follow the steps at https://a2ui.org/quickstart/agent/mobile.md to set up the A2UI quickstart mobile app and explain it to me.`

或者按照[分步演练](/quickstart/step-by-step/)操作。
> **注意**
  Travel A2UI 位于 A2UI Labs 中，路径为
  [samples/travel-a2ui](https://github.com/a2ui-project/labs/tree/main/samples/travel-a2ui)。它是一个用于学习 A2UI 的示例，不适用于生产环境。

## A2UI 如何融入此应用

A2UI 是为你的智能体提供的 SDK，也是为你的应用提供的渲染器。以下是各个部分在 Travel A2UI 中的位置：

一个服务器同时提供 API、位于 `/` 的 React 应用以及位于 `/flutter/` 的 Flutter 应用。客户端对旅行一无所知：每个客户端只知道如何绘制目录中的组件。作为构建者，你决定目录中包含什么；智能体决定从目录中绘制什么。[A2UI 的工作原理](/concepts/overview/) 以同样的图景介绍了任意 A2UI 应用。

## 你将学到什么

一旦运行起来，你的智能体（或[分步演练](/quickstart/step-by-step/)）会在应用打开的情况下讲解：

1. **屏幕上哪些是 A2UI**，哪些是普通应用代码：界面、其中的组件，以及它们展示的数据。
2. **目录**：智能体可以使用的组件和客户端函数，以及为什么它是护栏。
3. **智能体技能**：如何教会模型为目录编写 A2UI。
4. **模型编写的内容与客户端接收的内容**：A2UI Express、智能体 SDK 将其转换成的 A2UI 消息，以及应用这些消息的 MessageProcessor。
5. **渲染器**：这里的两个渲染器，以及 A2UI 拥有的其他渲染器。

## 其他快速路径

无需克隆任何内容即可试用 A2UI：

- **智能体技能**：在项目中运行 `npx skills add a2ui-project/a2ui`，为你的编码智能体提供 A2UI 的协议规则、SDK 集成指南和目录编写工作流（参见 [获取帮助](/get-help/)）。
- **[A2UI Composer](https://a2ui-editor.ag-ui.com)**（[源代码](https://github.com/a2ui-project/a2ui/tree/main/tools/composer)）：一个可视化工作区，可用于向助手发送提示、检查流式消息和 `dataModel` 更新，并并排编辑界面。
- **[A2UI Playground](https://go.copilotkit.ai/a2ui-playground)**：一个浏览器沙盒，无需本地设置即可试用 A2UI 提示和组件目录。
