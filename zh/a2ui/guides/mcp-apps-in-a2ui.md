# 在 A2UI 界面面中嵌入 MCP Apps

> 在你的 Web 应用中配置 McpApp，运行看板展示，并理解双重 iframe 隔离与状态同步。

规范 URL：https://a2ui.org/guides/mcp-apps-in-a2ui/

`@a2ui/catalog-mcp` 中的 `McpApp` 组件将交互式 **[Model Context Protocol (MCP) Apps](https://github.com/modelcontextprotocol/ext-apps)** 嵌入 A2UI 界面面，使第三方 HTML 小组件、原生 A2UI 组件和你的智能体保持同步。

标准 A2UI 组件涵盖表单、卡片和列表，而 MCP Apps 允许 MCP 服务端随其工具一起提供自定义 HTML 小组件，例如拖放式看板或 3D 画布。当你将 `McpApp` 放置在界面面上时，`@a2ui/catalog-mcp` 会在隔离沙箱中运行该 HTML，并将其状态和工具调用与周围的 UI 连接起来。

> **注意**
> 请参阅 [MCP 集成概览](/guides/mcp-overview/) 以比较全部四种 MCP 模式。请先在 [从 A2UI 调用 MCP 工具](/guides/mcp-catalog/#quick-setup) 中安装 `@a2ui/catalog-mcp` 并向 `configureMcpCatalog` 注册 `mcpCatalog`。如果你的 MCP 服务端返回的是 `a2ui://` JSON 布局而非 HTML 小组件，请参阅 [从 MCP 服务端提供 A2UI 布局](/guides/a2ui-over-mcp/)。

<img
  src={`${baseUrl}/assets/mcp-apps-calculator-demo.gif`}
  alt="MCP 计算器演示，展示宿主加载应用、打开计算器并与智能体聊天"
/>

---

## 在你的 Web 应用中设置 McpApp

在 Lit、React 或 Angular 应用中注册 `mcpCatalog` 和 `configureMcpCatalog` 后（参见 [从 A2UI 调用 MCP 工具](/guides/mcp-catalog/#quick-setup)），提供沙箱中继文件，并将 [`McpApp`](/guides/mcp-catalog/#mcp_catalog.json/components/McpApp) 添加到你的界面面。

### 提供沙箱文件

`McpApp` 从你应用源上的 `/a2ui-sandbox/` 加载其外部沙箱中继。配置你的打包器或 Web 服务器，使其在 `/a2ui-sandbox/` 处提供 `node_modules/@a2ui/sandbox/sandbox`：

#### Vite

将该文件夹复制到 `public/a2ui-sandbox/`，或在构建时使用 [`vite-plugin-static-copy`](https://github.com/sapphi-red/vite-plugin-static-copy) 复制：



```ts
import {defineConfig} from 'vite';
import {viteStaticCopy} from 'vite-plugin-static-copy';

export default defineConfig({
  plugins: [
    viteStaticCopy({
      targets: [{src: 'node_modules/@a2ui/sandbox/sandbox/*', dest: 'a2ui-sandbox'}],
    }),
  ],
});
```



#### Angular CLI

将沙箱目录添加到 `angular.json` 中的 `assets` 数组：



```json
{
  "glob": "**/*",
  "input": "node_modules/@a2ui/sandbox/sandbox",
  "output": "a2ui-sandbox"
}
```



#### 静态服务器

将 `node_modules/@a2ui/sandbox/sandbox` 复制到与你应用同源的 `<web root>/a2ui-sandbox`。

> **注意**
> `@a2ui/sandbox` 是 `@a2ui/catalog-mcp` 的依赖项。在严格的 `node_modules` 布局下，如果传递依赖项不会被提升到根 `node_modules/@a2ui/sandbox` 目录，请将 `@a2ui/sandbox` 添加为与 `@a2ui/catalog-mcp` 兼容版本的直接依赖项（以便只安装一份副本），或者使用 `createRequire` 从 `@a2ui/catalog-mcp` 的模块上下文中解析 `@a2ui/sandbox/sandbox/sandbox.html`。

### 将 McpApp 添加到界面面

将 `McpApp` 放置在 A2UI v1.0 界面面上，并指定其 HTML 文档（`htmlContent`）、它共享的任何界面面数据路径（`data.paths`）以及它被允许调用的任何 MCP 工具（`allowedTools`）：



```json
{
  "id": "scene3d_app",
  "component": "McpApp",
  "@catalogId": "https://a2ui.org/specification/v1_0/catalogs/mcp/catalog.json",
  "title": "3D Holographic Geometry Studio",
  "allowedTools": ["capture_3d_snapshot"],
  "data": {
    "paths": {
      "scene3d": "/scene3d",
      "modelContext": "/scene3d/modelContext"
    }
  },
  "htmlContent": "<!doctype html><html><body>...<script>...</script></body></html>"
}
```



在此组件中，界面面上对 `/scene3d` 的更新会推送到小组件中，小组件内对 `scene3d` 的编辑会更新同级 A2UI 组件，而 `["capture_3d_snapshot"]` 之外的任何工具调用都会被阻止。

<details>
<summary>所有 <code>McpApp</code> 组件属性</summary>

嵌入的 `McpApp` 与你的页面 DOM、Cookie 和浏览器存储隔离，仅通过显式属性与你的界面面交互：

| 属性           | 必需 | 用途                                                                                                                                             |
| :----------------- | :------- | :-------------------------------------------------------------------------------------------------------------------------------------------------- |
| `htmlContent`      | 是      | 应用的 HTML 文档（以 `url_encoded:` 开头的值会先进行 URL 解码）。                                                               |
| `title`            | 否       | iframe 的无障碍标题（默认为 `"MCP App"`）。                                                                                          |
| `data.paths`       | 否       | 将应用内部的状态键（加上保留的 `toolInput`、`toolResult` 和 `modelContext` 键）映射到数据模型路径，以实现双向响应式同步。    |
| `allowedTools`     | 否       | 应用被允许调用的 MCP 工具名称列表。未列出的工具调用会被拒绝。                                                                |
| `allowedFunctions` | 否       | A2UI 组件目录函数名称到参数 JSON 模式的映射，应用被允许调用这些函数。                                                      |
| `csp`              | 否       | 来自资源 `_meta.ui.csp` 的内容安全策略域名允许列表（`connectDomains`、`resourceDomains`、`frameDomains`、`baseUriDomains`）。 |
| `permissions`      | 否       | 从资源 `_meta.ui.permissions` 委托的浏览器权限（`camera`、`microphone`、`geolocation`、`clipboardWrite`）。                   |

当 `callMcpTool` 返回的工具结果包含 MCP App `ui://` 资源时，其 `resourceUri`、`html`、`csp` 和 `permissions` 字段也会包含在 `callMcpTool` 载荷中，以便你可以将 `McpApp` 属性绑定到它们。

</details>

### 设置框架样式

`McpApp` 初始高度为 `500px`，并在嵌入的小组件报告其内容尺寸时自动调整大小。使用 `a2ui-mcp-app` 或任何父元素上的 CSS 自定义属性来自定义容器：



```css
a2ui-mcp-app {
  --a2ui-sandboxed-frame-height: 400px;
  --a2ui-sandboxed-frame-border: 1px solid #e2e8f0;
  --a2ui-sandboxed-frame-border-radius: 12px;
  --a2ui-sandboxed-frame-background: #ffffff;
}
```



<details>
<summary>CSS 自定义属性的默认值</summary>

| CSS 自定义属性                    | 默认值                                                              | 用途                                |
| :------------------------------------- | :------------------------------------------------------------------- | :------------------------------------- |
| `--a2ui-sandboxed-frame-height`        | `500px`                                                              | 自动调整大小前的初始高度。     |
| `--a2ui-sandboxed-frame-border`        | `var(--a2ui-border-width, 1px) solid var(--a2ui-color-border, #ccc)` | 框架周围的边框。               |
| `--a2ui-sandboxed-frame-border-radius` | `var(--a2ui-border-radius, 8px)`                                     | 框架的圆角半径。            |
| `--a2ui-sandboxed-frame-background`    | `#fff`                                                               | 透明内容背后的背景。 |

</details>

---

<span id="samples"></span>## 快速开始：运行看板展示

查看 MCP App 在 A2UI v1.0 界面面内运行的最快方式是运行看板展示（[A2UI Labs](https://github.com/a2ui-project/labs) 中的 [`samples/a2ui-kanban/`](https://github.com/a2ui-project/labs/tree/main/samples/a2ui-kanban)）。它连接三个本地进程：一个提供拖放看板小组件的 MCP 服务端（`ui://kanban/board`）、一个 Python 智能体，以及一个使用 `basicCatalog` 和 `mcpCatalog` 构建的 Lit 聊天应用。

### 前置条件

在从 [A2UI Labs 仓库](https://github.com/a2ui-project/labs)的克隆中运行示例之前，请安装以下工具：

1. Python 3.10 或更高版本，用于智能体后端。
2. [`uv`](https://docs.astral.sh/uv/)，用于安装 Python 依赖并启动智能体。
3. Node.js 22.12 或更高版本，并启用 Corepack（`corepack enable`），以便 `yarn` 使用每个项目固定的版本。
4. 来自 [Google AI Studio](https://aistudio.google.com/apikey) 的 `GEMINI_API_KEY`，或使用 `KANBAN_AGENT=scripted` 在没有 API 密钥的情况下尝试引导式演练。

### 启动三个服务

MCP 服务端和聊天应用是两个独立的 Yarn 项目，它们安装已发布的 `@a2ui/*` 包。在 A2UI Labs 仓库的根目录下，安装各自的依赖：



```bash
cd samples/a2ui-kanban
(cd mcp-server && yarn install)
(cd client && yarn install)
```



然后从 A2UI Labs 仓库的根目录打开三个终端。

#### 启动 MCP 服务端

在第一个终端中，构建服务端和看板小组件，并在 `http://localhost:8788/mcp` 上启动看板 MCP 服务端：



```bash
cd samples/a2ui-kanban/mcp-server
yarn build
yarn start
```



#### 启动看板智能体

在第二个终端中，在 `http://localhost:10007` 上启动 Python A2A 智能体：



```bash
cd samples/a2ui-kanban/agent
export GEMINI_API_KEY="your-api-key"  # or: export KANBAN_AGENT=scripted
uv run python .
```



#### 启动聊天应用

在第三个终端中，在 `http://localhost:5173` 上启动 Vite 开发服务器：



```bash
cd samples/a2ui-kanban/client
yarn dev
```



### 在浏览器中尝试的操作

打开 `http://localhost:5173/` 并尝试以下交互，以查看小组件、A2UI 界面面和智能体协同工作：

1. 点击 **“Show me the sprint board”**，渲染沙箱化的看板小组件，以及原生 A2UI 摘要徽章和快速添加任务栏。
2. 在小组件内将卡片跨列拖动，观察同级 A2UI 列计数立即更新，而无需等待智能体回合。
3. 在 A2UI 快速添加栏中输入标题和负责人，然后点击 **“Add task”**，从浏览器调用 MCP 服务端，同时更新看板小组件和徽章。
4. 点击卡片将其选中，然后在聊天中要求智能体使用小组件共享的选择上下文来拆分或移动该卡片。
5. 打开页面右侧的 **Protocol Debug Inspector** 抽屉，检查每个操作背后的实时 A2UI 消息、`postMessage` 帧和 MCP 工具调用。

较早的 v0.9 示例（在 Angular 客户端中包含 Calculator 和 Pong 小组件）已从仓库中移除。其最后一个版本保留在历史记录中：[Calculator MCP 服务端](https://github.com/a2ui-project/a2ui/tree/f7f75d31e24660c5f2db87618772c207532a8818/samples/community/mcp/mcp-apps-calculator)、[代理智能体](https://github.com/a2ui-project/a2ui/tree/f7f75d31e24660c5f2db87618772c207532a8818/samples/community/agent/adk/mcp_app_proxy) 和 [Angular 客户端](https://github.com/a2ui-project/a2ui/tree/f7f75d31e24660c5f2db87618772c207532a8818/samples/community/client/angular)。

<details>
<summary>看板展示故障排除</summary>

如果示例构建或加载失败，请检查以下常见问题：

| 症状                                       | 修复                                                                                                                                              |
| :-------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------- |
| `GEMINI_API_KEY environment variable not set` | 在该终端中导出 `GEMINI_API_KEY`，在智能体目录中添加 `.env` 文件，或设置 `KANBAN_AGENT=scripted`。                              |
| 端口 `8788` 或 `10007` 已被占用      | 在其他端口上启动服务，并将 `?mcp_url=http://localhost:<port>/mcp&agent_url=http://localhost:<port>` 传递给 `http://localhost:5173/`。 |
| 智能体或 MCP 服务端返回 `403`         | 在 `http://localhost:5173` 或 `http://127.0.0.1:5173` 打开聊天应用，或在 `KANBAN_ALLOWED_ORIGINS` 中列出你的来源。                        |

</details>

---

## McpApp 的底层工作原理

当你超越示例并审查用于生产的 `McpApp` 时，有两个设计选择最为重要：如何将不受信任的 HTML 与宿主应用隔离，以及状态如何安全地跨越该边界。

### 双重 iframe 沙箱

将第三方 HTML 放入同时具有 `allow-scripts` 和 `allow-same-origin` 的单个 iframe 中是不安全的，因为该框架内的脚本与你的应用共享来源，可以读取 cookie、Web 存储或 `window.parent.document`。

相反，`McpApp` 使用两个嵌套的 iframe。外部代理框架加载 `/a2ui-sandbox/sandbox.html`，检查消息来源，并将不受信任的 HTML 注入仅具有 `sandbox="allow-scripts"` 的内部 `srcdoc` iframe 中。如果没有 `allow-same-origin`，浏览器会为内部框架分配一个唯一的不透明来源（`null`），从而阻止访问你应用的 DOM、cookie 和存储。

在下图中，宿主 Web 应用渲染一个包含 `McpApp`（`a2ui-mcp-app`）的 A2UI 界面面。该元素与外部 `/a2ui-sandbox/sandbox.html` 代理 iframe 交换经过来源检查的 `postMessage` 事件，后者将 JSON-RPC 2.0 消息转发到运行在不透明来源上且具有 `sandbox='allow-scripts'` 的内部 `srcdoc` iframe，并从中转发消息。



```mermaid
flowchart TD
    subgraph HostApp ["Host Web Application"]
        A["A2UI surface"] --> B["McpApp (a2ui-mcp-app)"]
    end
    subgraph OuterProxy ["Outer Sandbox Proxy"]
        B <-->|"Origin-checked postMessage"| C["iframe /a2ui-sandbox/sandbox.html"]
    end
    subgraph InnerFrame ["Embedded MCP App"]
        C <-->|"JSON-RPC 2.0 relay"| D["iframe srcdoc (opaque origin, sandbox='allow-scripts')"]
    end
```



<details>
<summary>高级：外部代理检查、CSP 允许列表和编写约束</summary>

每个 `McpApp` 实例在其两个框架之间强制执行以下规则：

1. 外部框架从你应用来源上的 `/a2ui-sandbox/` 加载 `sandbox.html`，或从通过 `configureMcpCatalog({sandbox: {baseUrl}})` 设置的专用沙箱来源加载。当托管在单独来源上时，`sandbox.html` 会运行启动自检，验证其无法访问 `window.top`；在同一来源上，`@a2ui/catalog-mcp` 会自动禁用该检查。
2. 内部框架仅接收 `sandbox="allow-scripts"`。省略 `allow-same-origin` 会隔离 cookie 和存储，省略 `allow-top-navigation` 和 `allow-top-navigation-by-user-activation` 会阻止框架突破重定向（`window.top.location = "..."`），省略 `allow-popups`、`allow-forms` 和 `allow-modals` 会阻止未经提示的窗口、表单提交和模态对话框。
3. 在注入 `srcdoc` 之前，外部代理会应用 `csp`（`_meta.ui.csp`）中的任何内容安全策略域允许列表，以及 `permissions`（`_meta.ui.permissions`，例如 `camera`、`microphone`、`geolocation` 和 `clipboard-write`）中的浏览器能力标志。

如果你正在编写要在此沙箱内运行的 MCP App，请记住三个浏览器限制：

1. `localStorage`、`sessionStorage`、`IndexedDB` 和 cookie 在不透明的 `null` 来源内会抛出安全错误。通过 `tools/call` 在 MCP 服务端上持久化状态，或通过 `data.paths` 与宿主界面面同步状态。2. `window.parent.document` 和 `window.top` 被阻止。使用 `ui/notifications/size-changed` 请求 iframe 高度更新，并使用 `ui/open-link` 在新标签页中打开外部 `http:` 或 `https:` 链接。
3. 除非 MCP 资源在 `_meta.ui.csp` 下列出它们的域名（`connectDomains`、`resourceDomains`、`frameDomains`、`baseUriDomains`），否则 `srcdoc` 内的外部网络请求、图像、字体和子框架都会被阻止。

要在你的打包器中提供 `/a2ui-sandbox/` 并配置 [`McpApp`](/guides/mcp-catalog/#mcp_catalog.json/components/McpApp) 属性，请参阅[在你的 Web 应用中设置 McpApp](#set-up-mcpapp-in-your-web-app)。有关启动握手（`ui/notifications/sandbox-proxy-ready`、`ui/notifications/sandbox-resource-ready` 和 `ui/initialize`），请参阅 [MCP App 组件规范](https://github.com/a2ui-project/a2ui/blob/main/catalogs/mcp/v1/mcp_app_specification.md)。

</details>

### 同步状态和工具调用

沙箱加载后，`McpApp` 通过 JSON-RPC 2.0 桥接四条通信路径：与同级 A2UI 组件共享的响应式双向数据路径、从浏览器直接发起的 MCP 工具调用、本地 A2UI 组件目录函数调用，以及发送给智能体的后续消息或上下文更新。

在下图中，宿主 Web 应用持有 `MessageProcessor` 和界面面数据模型，以及 `McpApp` 及其同级 A2UI 组件。`McpApp` 在本地将绑定的 `data.paths` 键和 `allowedFunctions` 与 `MessageProcessor` 同步，通过 `getMcpClientForTool` 直接调用允许的 MCP 工具，并将 `a2ui.mcpAppMessage` 操作和 `modelContext` 状态转发给 AI 智能体，后者可以调用 MCP 工具并将 `updateDataModel` 或 `updateComponents` 消息流式发送回 `MessageProcessor`。



```mermaid
flowchart TD
    MCPServer["MCP Server (tools and ui:// HTML resources)"]
    Agent["AI Agent (streams A2UI v1.0 messages)"]

    subgraph HostApp ["Host Web Application"]
        direction TB
        Processor["MessageProcessor and Surface Data Model"]

        subgraph SurfaceTree ["A2UI Surface"]
            McpComponent["McpApp Component (double-iframe HTML widget)"]
            Siblings["Sibling A2UI Components (Text, Button, TextField)"]
        end

        McpComponent <-->|"1. Two-way data.paths and allowedFunctions"| Processor
        Processor <-->|"Reactive @path and @call bindings"| Siblings
    end

    McpComponent ==>|"2. Direct tools/call (getMcpClientForTool)"| MCPServer
    Siblings ==>|"callMcpTool"| MCPServer
    Processor ==>|"3. a2ui.mcpAppMessage and modelContext"| Agent
    Agent <==>|"MCP tool calls"| MCPServer
    Agent ==>|"4. updateDataModel or updateComponents"| Processor
```



<details>
<summary>高级：JSON-RPC 2.0 通道以及看板展示如何使用它们</summary>

`McpApp` 使用 `@modelcontextprotocol/ext-apps/app-bridge` 加上 A2UI v1.0 扩展，通过四个通道与嵌入式小组件通信：

1. 双向本地数据绑定（`data.paths`）。当界面面数据模型中的绑定路径发生变化时（来自同级输入、客户端函数或来自智能体的 `updateDataModel` 消息），`McpApp` 会向小组件发送 `ui/notifications/data-model-update`（当绑定 `toolInput` 或 `toolResult` 时，还会发送标准的 `ui/notifications/tool-input` 和 `ui/notifications/tool-result` 通知）。当小组件发出 `ui/notifications/data-model-change` 时，`McpApp` 会将新值写入绑定路径，以便同级 A2UI 组件立即更新。
2. 直接执行 MCP 工具（`tools/call`）。当小组件调用 `allowedTools` 中列出的工具，且宿主通过 `configureMcpCatalog` 注册了 `getMcpClientForTool` 时，`McpApp` 会直接调用 MCP 服务端并返回 `CallToolResult`。如果未配置浏览器 MCP 客户端，`McpApp` 会分派一个以该工具命名的 A2UI 操作，以便后端代理智能体可以改为运行它。未列出的工具名称会被拒绝并返回 JSON-RPC 错误。
3. 本地组件目录函数调用（`ui/requests/function-call`）。当 `allowedFunctions` 将 A2UI 组件目录函数名称映射到其参数的 JSON 模式时，小组件可以在界面面上本地验证参数并调用这些函数。
4. 智能体上下文和后续轮次（`ui/update-model-context` 和 `ui/message`）。调用 `ui/update-model-context` 会将小组件的活动选择或筛选状态写入界面面数据模型中的绑定 `modelContext` 路径，以便你的宿主可以将其附加到下一个用户轮次。调用 `ui/message` 会分派一个 `a2ui.mcpAppMessage` 操作，以便宿主可以将来自小组件的提示或事件转发给智能体。

在上面的看板展示中，每次交互都映射到这些通道之一：

1. 要求智能体移动或创建任务会调用服务端上的 MCP 工具，并将 `updateDataModel` 流式发送到 `/kanban/board`，`McpApp` 通过 `ui/notifications/data-model-update` 转发它。
2. 选择卡片或按负责人筛选会调用 `ui/update-model-context`，为下一个聊天轮次写入 `/kanban/modelContext` 和 `/kanban/selection`。
3. 拖动卡片会为 `board` 发送 `ui/notifications/data-model-change`，在本地更新 `/kanban/board`，并重新计算同级的 `Text` 列和 WIP 徽章（通过 `@call: transformData` 绑定）。
4. 放下卡片（`tools/call` 加 `ui/message`）或点击 **“Ask agent to split”**（`ui/message`）会向聊天宿主分派 `a2ui.mcpAppMessage`。
5. 提交快速添加任务栏会在浏览器中串联 `callMcpTool("create_task")`、`transformData` 和 `updateDataModel`，以零智能体轮次更新 `/kanban/board`。

</details>

---

## 排查 McpApp 问题

### McpApp 框架保持空白（/a2ui-sandbox/ 下出现 404）

检查 `node_modules/@a2ui/sandbox/sandbox` 是否在你的应用源上的 `/a2ui-sandbox/` 处提供（请参阅[提供沙箱文件](#serve-the-sandbox-files)），或者传入 `configureMcpCatalog({sandbox: {baseUrl}})` 并指定你托管这些文件的路径。

### 来自嵌入式 McpApp 的工具或函数调用被拒绝

检查浏览器控制台中的警告。小组件调用的每个 MCP 工具都必须列在 `allowedTools` 中，每个 A2UI 函数都必须列在 `allowedFunctions` 中，并在 `mcpCatalog` 或界面面的组件目录中注册。

---

## 后续步骤

1. 安装 `@a2ui/catalog-mcp`，并在[从 A2UI 调用 MCP 工具](/guides/mcp-catalog/)中调用无头 MCP 工具。
2. 在 [MCP App 组件规范](https://github.com/a2ui-project/a2ui/blob/main/catalogs/mcp/v1/mcp_app_specification.md)中查看握手生命周期、JSON-RPC 消息模式和循环预防规则。
3. 在[从 MCP 服务端提供 A2UI 布局](/guides/a2ui-over-mcp/)中构建一个返回可复用 A2UI 组件布局的 MCP 服务端。
4. 在[在 MCP App 内渲染 A2UI](/guides/a2ui-in-mcp-apps/)中于 MCP App 内打包 A2UI 渲染器。