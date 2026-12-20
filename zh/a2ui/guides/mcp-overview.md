# MCP 集成概述

> 根据你的应用场景，选择合适的方式将 A2UI 界面面与模型上下文协议（MCP）服务端和应用连接起来。

规范 URL：https://a2ui.org/guides/mcp-overview/

A2UI 与 **[模型上下文协议（MCP）](https://modelcontextprotocol.io/)** 有四种集成方式，具体取决于你的应用或外部 MCP 客户端是否拥有外层宿主，以及 MCP 服务端返回的是结构化 JSON 数据、可复用的 A2UI 布局模板，还是沙箱化的 HTML 应用。

## 选择 MCP 集成方式

使用下表选择与你的宿主环境和 MCP 服务端输出相匹配的指南：

| 你的目标                                                       | 外层宿主             | MCP 服务端输出                               | 指南                                                      |
| :-------------------------------------------------------------- | :--------------------- | :---------------------------------------------- | :--------------------------------------------------------- |
| 从 A2UI 输入框和按钮调用无头 MCP 工具          | 你的 A2UI Web 应用      | JSON 或纯文本工具结果                 | [从 A2UI 调用 MCP 工具](/guides/mcp-catalog/)                |
| 从工具返回可复用的 A2UI 布局和每次调用的数据       | 你的 A2UI Web 应用      | `a2ui://` 模板（`application/a2ui+json`）   | [从 MCP 服务端提供 A2UI 布局](/guides/a2ui-over-mcp/) |
| 在 A2UI 界面面上嵌入第三方交互式 HTML 小组件   | 你的 A2UI Web 应用      | `ui://` HTML 应用（`text/html;profile=mcp-app`） | [在 A2UI 界面面中嵌入 MCP 应用](/guides/mcp-apps-in-a2ui/)    |
| 在 Claude Desktop、Cursor 或 VS Code 中显示 A2UI 界面面 | 外部 MCP 应用宿主 | 包含 A2UI 渲染器的 `ui://` HTML 包 | [在 MCP 应用中渲染 A2UI](/guides/a2ui-in-mcp-apps/)      |

## 各集成方式如何配合

1. 当你拥有 Web 应用时，`@a2ui/catalog-mcp` 会将你的 Lit、React 或 Angular 渲染器直接连接到 MCP `Client` 会话。界面面可以使用 `callMcpTool` 调用工具，并将返回的 JSON 写入界面面的[数据模型](/concepts/data-binding/)（[从 A2UI 调用 MCP 工具](/guides/mcp-catalog/)），或者使用 `McpApp` 在双重 iframe 沙箱中挂载第三方 `ui://` HTML 小组件（[在 A2UI 界面面中嵌入 MCP 应用](/guides/mcp-apps-in-a2ui/)）。
2. 当 MCP 服务端发出 A2UI 消息（`application/a2ui+json`）时，它可以将声明式组件布局发布为 `a2ui://` 资源，并从 `tools/call` 返回紧凑的 `updateDataModel` 更新（[从 MCP 服务端提供 A2UI 布局](/guides/a2ui-over-mcp/)）。如果外层客户端支持 MCP 应用（`ui://` HTML iframe）而非原生支持 A2UI，你的服务端可以将 A2UI Web 渲染器打包进 `ui://` HTML 包本身（[在 MCP 应用中渲染 A2UI](/guides/a2ui-in-mcp-apps/)）。