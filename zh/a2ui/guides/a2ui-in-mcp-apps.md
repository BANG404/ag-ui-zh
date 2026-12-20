# 在 MCP App 中渲染 A2UI

> 将 A2UI 渲染器打包进 MCP App 的 ui:// 资源中，使现有 MCP 宿主无需原生宿主代码即可显示交互式 A2UI 界面面。

规范 URL：https://a2ui.org/guides/a2ui-in-mcp-apps/

**[MCP App](https://modelcontextprotocol.io/extensions/apps/overview)** 可以在其 `ui://` HTML 资源（`text/html;profile=mcp-app`）中打包一个内嵌的 A2UI Web 渲染器，使现有 [Model Context Protocol (MCP)](https://modelcontextprotocol.io/) 宿主无需向宿主应用添加 A2UI 渲染器代码即可显示交互式 A2UI 界面面。

无需要求每个 MCP 客户端（例如 Claude Desktop、MCP Inspector 或 IDE）安装 A2UI SDK，你的 MCP 服务端会提供一个自包含的 HTML 包，在宿主的隔离 iframe 中挂载 `<a2ui-surface>`。当服务端上的工具返回 `application/a2ui+json` 载荷时，内嵌应用会将这些消息送入其自身的 [`MessageProcessor`](/concepts/sdks/#core-sdk)，并通过 MCP Apps 的 `tools/call` 通道将用户操作转发回去。

> **注意**
> 请参阅 [MCP 集成概览](/guides/mcp-overview/) 以比较全部四种 MCP 模式。当外部宿主支持 MCP Apps（`ui://` HTML iframe）而非原生支持 A2UI 时，请使用此模式。
> 对于反向架构（在你自己的 A2UI 宿主中嵌入第三方 MCP App 小组件），请参阅 [在 A2UI 界面面中嵌入 MCP Apps](/guides/mcp-apps-in-a2ui/)。如果宿主和服务端都原生支持 A2UI，并且你希望在不使用 iframe 的情况下通过 MCP 提供可复用的 A2UI 布局模板，请参阅 [从 MCP 服务端提供 A2UI 布局](/guides/a2ui-over-mcp/) 和 [从 A2UI 调用 MCP 工具](/guides/mcp-catalog/)。

<img
  src={`${baseUrl}/assets/editor.gif`}
  alt="生成式文档编辑器演示，展示 MCP App 中选中的文本触发上下文相关的 A2UI 控件以修订内容"
/>

---

<span id="quick-start-run-the-sample"></span>

## 参考示例

`a2ui-in-mcpapps` 示例已从 A2UI 仓库中移除，它端到端地实现了此模式，你仍然可以阅读[其最后一个版本](https://github.com/a2ui-project/a2ui/tree/f7f75d31e24660c5f2db87618772c207532a8818/samples/community/mcp/a2ui-in-mcpapps/)。它包含一个 Python MCP 服务端（`server/server.py`）、两个单文件 Angular 微应用（`ui://editor/app` 用于生成式文档编辑器，`ui://basic/app` 用于计数器），以及一个运行双重 iframe 沙箱的 Angular MCP Apps 宿主（`client/`）。

该示例发出 A2UI `v0.8` 消息（`surfaceUpdate`、`dataModelUpdate` 和 `beginRendering`），由微应用内的 `@a2ui/angular` `0.10.x` 渲染。下面的实现演练将此模式更新为使用 `v1.0` 和 `v0.9.1` 线载荷，并采用 `@a2ui/lit` 和 `@a2ui/web_core`。

---

## 架构与端到端流程

在原生 A2UI 客户端集成中，外部宿主应用拥有 `MessageProcessor` 并直接在其 DOM 中渲染 A2UI 组件。将 A2UI 嵌入 MCP App 会将 A2UI 运行时移到 iframe 边界之外，从而使任何符合标准的 [MCP Apps](https://github.com/modelcontextprotocol/ext-apps) 宿主都能原样渲染 A2UI 界面面：

1. **MCP 服务端**在 `ui://` URI（`mimeType: "text/html;profile=mcp-app"`）下发布一个或多个自包含 HTML 包，同时提供入口工具和 UI 回调工具，这些工具返回携带 `application/a2ui+json` 消息的 `EmbeddedResource` 项。
2. **MCP 宿主应用**连接到 MCP 服务端，检查被调用工具上的 `_meta.ui.resourceUri`，通过 `resources/read` 获取 `ui://` HTML，并挂载一个外部沙箱代理 iframe（`sandbox.html`），该 iframe 将 HTML 注入到带有 `sandbox="allow-scripts"` 的内部 `srcdoc` iframe 中。
3. **内嵌 MCP App** 在该不透明源的 `srcdoc` 框架内运行。它打包自己的 A2UI Web 渲染器（`MessageProcessor`、组件目录和 `<a2ui-surface>`），渲染 `application/a2ui+json` 载荷以及任何自定义 Web 视图（例如 `ui://editor/app` 中的 Editor.js 画布），并将 A2UI 操作事件转换为通过宿主中继的 JSON-RPC 2.0 `tools/call` 请求。

MCP Apps 工具描述符还通过 `_meta.ui.visibility` 限定哪个参与者可以调用每个工具（正如参考示例在 [`server/server.py`](https://github.com/a2ui-project/a2ui/blob/f7f75d31e24660c5f2db87618772c207532a8818/samples/community/mcp/a2ui-in-mcpapps/server/server.py) 中所做的那样）：

1. 诸如 `get_editor_app` 和 `get_basic_app` 的入口工具声明 `_meta.ui.resourceUri` 和 `visibility: ["model"]`，向语言模型暴露单个启动器工具。
2. 诸如 `increase_counter`、`smart_editor_get_controls` 和 `smart_editor_apply` 的细粒度 UI 交互工具声明 `visibility: ["app"]`，允许沙箱视图通过 `tools/call` 调用它们，而不会向模型的工具列表添加 UI 回调噪声。

下面的时序图追踪了跨 MCP 服务端、外部 MCP 宿主应用、沙箱代理 iframe 以及运行 A2UI 渲染器的内嵌 MCP App 的完整消息生命周期。在启动期间，宿主列出工具以发现 `_meta.ui.resourceUri` 和 `_meta.ui.visibility`，通过 `tools/call` 调用入口工具，通过 `resources/read` 获取 `ui://` HTML 文档，并通过沙箱代理将其注入到隔离的 `srcdoc` iframe 中。一旦内嵌应用完成 `ui/initialize` 和 `ui/notifications/initialized` 握手，宿主通过 `ui/notifications/tool-result` 转发入口工具的结果，应用将内嵌的 `application/a2ui+json` 消息送入 `MessageProcessor` 以挂载 A2UI 界面面。当用户在该界面面上点击按钮或提交表单时，`MessageProcessor` 分派一个操作，应用通过代理向宿主发送 JSON-RPC `tools/call` 请求，服务端返回新的 `application/a2ui+json` 载荷（例如 `updateDataModel`），从而就地更新渲染的界面面。



```mermaid
sequenceDiagram
  participant Server as MCP Server
  participant Host as MCP Host Application
  participant Proxy as Sandbox Proxy Iframe
  participant App as Embedded MCP App + A2UI Renderer

  Host->>Server: tools/list (discover _meta.ui.resourceUri & visibility)
  Server-->>Host: Tool definitions
  Host->>Server: tools/call (open_counter_app)
  Server-->>Host: CallToolResult (EmbeddedResource application/a2ui+json)
  Host->>Server: resources/read (ui://counter/app)
  Server-->>Host: TextResourceContents (HTML MCP App bundle)
  Host->>Proxy: Load sandbox proxy and send ui/notifications/sandbox-resource-ready
  Proxy->>App: Inject self-contained HTML into srcdoc (allow-scripts)
  App->>Host: ui/initialize (relayed via Proxy)
  Host-->>App: InitializeResult (hostCapabilities, hostContext)
  App->>Host: ui/notifications/initialized
  Host->>App: ui/notifications/tool-result (initial CallToolResult)
  Note over App: Extract application/a2ui+json and run MessageProcessor.processMessages
  Note over App: User clicks Button on a2ui-surface
  App->>Host: tools/call (increase_counter, arguments from action.context)
  Host->>Server: tools/call (increase_counter)
  Server-->>Host: CallToolResult (updateDataModel in application/a2ui+json)
  Host-->>App: CallToolResult response
  Note over App: Apply updateDataModel to MessageProcessor
```



---

## 构建带有内嵌 A2UI 渲染器的 MCP App

以下三个步骤使用 `@modelcontextprotocol/ext-apps`、`@a2ui/lit`、`@a2ui/web_core` 和 Vite 构建一个最小 MCP App。

### 步骤 1：注册 ui:// 资源和 MCP 工具

首先定义服务端工具在 `EmbeddedResource` 项（`mimeType: "application/a2ui+json"`）内返回的 A2UI 消息。下面的示例使用基础组件目录，不过 A2UI 组件目录是特定于领域的，你的内嵌包可以注册任何自定义组件目录（请参阅[如何定义组件目录](/guides/defining-a-catalog/)）。

在 `v1.0` 中，协议消息设置 `"version": "1.0"`，表达式使用 `@path` 和 `@call`，组件 ID 遵循 UAX #31 标识符语法（例如 `main_column`），并且 `Text` 支持 Markdown 标题。在 `v0.9.1` 中，消息设置 `"version": "v0.9"`，表达式使用 `path` 和 `call`（字符串值函数调用上使用 `"returnType": "string"`），并且 `Text.variant` 包含 `"h3"`。

以下是 `open_counter_app` 返回的初始界面面载荷：

#### v1.0



```json
[
  {
    "version": "1.0",
    "createSurface": {
      "surfaceId": "counter_card",
      "catalogId": "https://a2ui.org/specification/v1_0/catalogs/basic/catalog.json"
    }
  },
  {
    "version": "1.0",
    "updateComponents": {
      "surfaceId": "counter_card",
      "components": [
        {
          "id": "root",
          "component": "Card",
          "child": "main_column"
        },
        {
          "id": "main_column",
          "component": "Column",
          "children": ["title_text", "count_text", "increment_button"]
        },
        {
          "id": "title_text",
          "component": "Text",
          "text": "### Live counter"
        },
        {
          "id": "count_text",
          "component": "Text",
          "text": {
            "@call": "formatString",
            "args": {
              "value": "Count: ${/count}"
            }
          }
        },
        {
          "id": "increment_button_text",
          "component": "Text",
          "text": "Increase counter"
        },
        {
          "id": "increment_button",
          "component": "Button",
          "child": "increment_button_text",
          "variant": "primary",
          "action": {
            "event": {
              "name": "increase_counter",
              "context": {
                "step": 1
              }
            }
          }
        }
      ]
    }
  },
  {
    "version": "1.0",
    "updateDataModel": {
      "surfaceId": "counter_card",
      "path": "/",
      "value": {
        "count": 0
      }
    }
  }
]
```#### v0.9.1



```json
[
  {
    "version": "v0.9",
    "createSurface": {
      "surfaceId": "counter_card",
      "catalogId": "https://a2ui.org/specification/v0_9/catalogs/basic/catalog.json"
    }
  },
  {
    "version": "v0.9",
    "updateComponents": {
      "surfaceId": "counter_card",
      "components": [
        {
          "id": "root",
          "component": "Card",
          "child": "main_column"
        },
        {
          "id": "main_column",
          "component": "Column",
          "children": ["title_text", "count_text", "increment_button"]
        },
        {
          "id": "title_text",
          "component": "Text",
          "text": "Live counter",
          "variant": "h3"
        },
        {
          "id": "count_text",
          "component": "Text",
          "text": {
            "call": "formatString",
            "args": {
              "value": "Count: ${/count}"
            },
            "returnType": "string"
          }
        },
        {
          "id": "increment_button_text",
          "component": "Text",
          "text": "Increase counter"
        },
        {
          "id": "increment_button",
          "component": "Button",
          "child": "increment_button_text",
          "variant": "primary",
          "action": {
            "event": {
              "name": "increase_counter",
              "context": {
                "step": 1
              }
            }
          }
        }
      ]
    }
  },
  {
    "version": "v0.9",
    "updateDataModel": {
      "surfaceId": "counter_card",
      "path": "/",
      "value": {
        "count": 0
      }
    }
  }
]
```



当嵌入式应用调用 `increase_counter` 时，该工具仅返回一条 [`updateDataModel`](/specification/v1.0/schemas/#agent_to_renderer.json/$defs/UpdateDataModelMessage) 消息（`v0.9.1` 中的 `server_to_client.json`），以便现有界面面更新 `/count` 而无需重建其组件树：

#### v1.0



```json
[
  {
    "version": "1.0",
    "updateDataModel": {
      "surfaceId": "counter_card",
      "path": "/count",
      "value": 1
    }
  }
]
```



#### v0.9.1



```json
[
  {
    "version": "v0.9",
    "updateDataModel": {
      "surfaceId": "counter_card",
      "path": "/count",
      "value": 1
    }
  }
]
```



在你的 MCP 服务端上注册 `ui://counter/app` HTML 资源（`text/html;profile=mcp-app`）、面向模型的 `open_counter_app` 入口工具，以及仅限应用使用的 `increase_counter` 回调工具：

#### TypeScript



```typescript
import fs from 'node:fs';
import {
  RESOURCE_MIME_TYPE,
  registerAppResource,
  registerAppTool,
} from '@modelcontextprotocol/ext-apps/server';
import {McpServer} from '@modelcontextprotocol/sdk/server/mcp.js';
import {z} from 'zod';

const A2UI_MIME_TYPE = 'application/a2ui+json';
const APP_URI = 'ui://counter/app';
let count = 0;

export function createCounterMcpServer(bundlePath: string): McpServer {
  const server = new McpServer({name: 'a2ui-counter-mcp-app', version: '1.0.0'});

  registerAppResource(
    server,
    'Counter MCP App',
    APP_URI,
    {
      description: 'Self-contained MCP App with an embedded A2UI renderer.',
      mimeType: RESOURCE_MIME_TYPE,
    },
    async () => ({
      contents: [
        {
          uri: APP_URI,
          mimeType: RESOURCE_MIME_TYPE,
          text: fs.readFileSync(bundlePath, 'utf8'),
        },
      ],
    }),
  );

  registerAppTool(
    server,
    'open_counter_app',
    {
      title: 'Open Counter App',
      description: 'Opens the counter view and returns its initial A2UI surface.',
      inputSchema: {},
      _meta: {
        ui: {
          resourceUri: APP_URI,
          visibility: ['model'],
        },
      },
    },
    async () => ({
      content: [
        {type: 'text', text: `Counter opened at ${count}.`},
        {
          type: 'resource',
          resource: {
            uri: 'a2ui://counter-card',
            mimeType: A2UI_MIME_TYPE,
            text: JSON.stringify(buildInitialSurfacePayload(count)),
          },
        },
      ],
    }),
  );

  server.registerTool(
    'increase_counter',
    {
      title: 'Increase Counter',
      description: 'Increments the counter and returns an A2UI updateDataModel payload.',
      inputSchema: {
        step: z.number().int().default(1),
      },
      _meta: {
        ui: {
          visibility: ['app'],
        },
      },
    },
    async ({step}) => {
      count += step;
      const update = [
        {
          version: '1.0',
          updateDataModel: {
            surfaceId: 'counter_card',
            path: '/count',
            value: count,
          },
        },
      ];
      return {
        content: [
          {type: 'text', text: `Count is now ${count}.`},
          {
            type: 'resource',
            resource: {
              uri: 'a2ui://counter-card/data',
              mimeType: A2UI_MIME_TYPE,
              text: JSON.stringify(update),
            },
          },
        ],
      };
    },
  );

  return server;
}
```



#### Python



```python
import json
from pathlib import Path
from typing import Any
from mcp import types
from mcp.server.lowlevel import Server
from mcp.server.lowlevel.helper_types import ReadResourceContents

A2UI_MIME_TYPE = "application/a2ui+json"
MCP_APP_MIME_TYPE = "text/html;profile=mcp-app"
APP_URI = "ui://counter/app"
BUNDLE_PATH = Path(__file__).parent / "dist" / "index.html"

app = Server("a2ui-counter-mcp-app")
count = 0

# Requires mcp<2 (pip install "mcp>=1.20,<2") for the 1.x low-level Server decorators.
@app.list_resources()
async def list_resources() -> list[types.Resource]:
    return [
        types.Resource(
            uri=APP_URI,
            name="Counter MCP App",
            mimeType=MCP_APP_MIME_TYPE,
            description="Self-contained MCP App with an embedded A2UI renderer.",
        )
    ]

@app.read_resource()
async def read_resource(uri: str) -> list[ReadResourceContents]:
    if str(uri) != APP_URI:
        raise ValueError(f"Unknown resource: {uri}")
    return [
        ReadResourceContents(
            content=BUNDLE_PATH.read_text(encoding="utf-8"),
            mime_type=MCP_APP_MIME_TYPE,
        )
    ]

@app.list_tools()
async def list_tools() -> list[types.Tool]:
    return [
        types.Tool(
            name="open_counter_app",
            title="Open Counter App",
            description="Opens the counter view and returns its initial A2UI surface.",
            inputSchema={"type": "object", "properties": {}},
            _meta={"ui": {"resourceUri": APP_URI, "visibility": ["model"]}},
        ),
        types.Tool(
            name="increase_counter",
            title="Increase Counter",
            description="Increments the counter and returns an A2UI updateDataModel payload.",
            inputSchema={
                "type": "object",
                "properties": {"step": {"type": "integer", "default": 1}},
            },
            _meta={"ui": {"visibility": ["app"]}},
        ),
    ]

@app.call_tool()
async def handle_call_tool(
    name: str, arguments: dict[str, Any]
) -> types.CallToolResult:
    global count
    if name == "open_counter_app":
        payload = build_initial_surface_payload(count)
        return types.CallToolResult(
            content=[
                types.TextContent(type="text", text=f"Counter opened at {count}."),
                types.EmbeddedResource(
                    type="resource",
                    resource=types.TextResourceContents(
                        uri="a2ui://counter-card",
                        mimeType=A2UI_MIME_TYPE,
                        text=json.dumps(payload),
                    ),
                ),
            ]
        )

    if name == "increase_counter":
        count += int(arguments.get("step", 1))
        update = [
            {
                "version": "1.0",
                "updateDataModel": {
                    "surfaceId": "counter_card",
                    "path": "/count",
                    "value": count,
                },
            }
        ]
        return types.CallToolResult(
            content=[
                types.TextContent(type="text", text=f"Count is now {count}."),
                types.EmbeddedResource(
                    type="resource",
                    resource=types.TextResourceContents(
                        uri="a2ui://counter-card/data",
                        mimeType=A2UI_MIME_TYPE,
                        text=json.dumps(update),
                    ),
                ),
            ]
        )

    raise ValueError(f"Unknown tool: {name}")
```



### 第 2 步：在 MCP App 中嵌入 A2UI 渲染器并转发操作

在 MCP App 项目中，安装 `@a2ui/lit`、`@a2ui/markdown-it`、`@a2ui/web_core`、`lit` 和 `@modelcontextprotocol/ext-apps`：



```bash
npm install @a2ui/lit @a2ui/markdown-it @a2ui/web_core lit @modelcontextprotocol/ext-apps
```



创建一个 `index.html` 入口点，并为你的界面面提供一个挂载元素：



```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Counter MCP App</title>
  </head>
  <body>
    <main id="surface-root"></main>
    <script type="module" src="/src/main.ts"></script>
  </body>
</html>
```



在 `src/main.ts` 中，通过 `setMarkdownRenderer` 注册 `renderMarkdown`，使用 `basicCatalog`（或你的自定义组件目录）初始化 `MessageProcessor`，在创建界面面时挂载 `<a2ui-surface>`，并使用来自 `@modelcontextprotocol/ext-apps` 的 `App` 来处理 `ui/initialize` 握手、传入的 `ui/notifications/tool-result` 载荷、自动 iframe 尺寸调整（`autoResize: true`），以及每当组件派发 [操作](/concepts/actions-and-functions/) 时发出的 `tools/call` 请求：

#### v1.0



```typescript
import {html, render} from 'lit';
import '@a2ui/lit';
import {renderMarkdown} from '@a2ui/markdown-it';
import {
  basicCatalog,
  MessageProcessor,
  setMarkdownRenderer,
  type ProcessableMessagePayload,
} from '@a2ui/web_core/v1_0';
import {App} from '@modelcontextprotocol/ext-apps';
import type {CallToolResult} from '@modelcontextprotocol/sdk/types.js';

setMarkdownRenderer(renderMarkdown);

const A2UI_MIME_TYPE = 'application/a2ui+json';
const rootEl = document.getElementById('surface-root')!;

const app = new App(
  {name: 'counter-mcp-app', version: '1.0.0'},
  {availableDisplayModes: ['inline']},
  {autoResize: true},
);

function applyToolResult(result: CallToolResult): void {
  for (const block of result.content ?? []) {
    if (
      block.type === 'resource' &&
      'text' in block.resource &&
      (block.resource.mimeType === A2UI_MIME_TYPE ||
        block.resource.mimeType === 'application/json+a2ui')
    ) {
      const messages = JSON.parse(block.resource.text) as ProcessableMessagePayload;
      processor.processMessages(messages);
    }
  }
}

const processor = new MessageProcessor([basicCatalog], async action => {
  const result = await app.callServerTool({
    name: action.name,
    arguments: action.context,
  });
  applyToolResult(result);
});

processor.onSurfaceCreated(surface => {
  render(html`<a2ui-surface .surface=${surface}></a2ui-surface>`, rootEl);
});

app.ontoolresult = params => {
  applyToolResult(params);
};

await app.connect();
```



#### v0.9.1



```typescript
import {html, render} from 'lit';
import {basicCatalog} from '@a2ui/lit/v0_9';
import {renderMarkdown} from '@a2ui/markdown-it';
import {
  MessageProcessor,
  setMarkdownRenderer,
  type ProcessableMessagePayload,
} from '@a2ui/web_core/v0_9';
import {App} from '@modelcontextprotocol/ext-apps';
import type {CallToolResult} from '@modelcontextprotocol/sdk/types.js';

setMarkdownRenderer(renderMarkdown);

const A2UI_MIME_TYPE = 'application/a2ui+json';
const rootEl = document.getElementById('surface-root')!;

const app = new App(
  {name: 'counter-mcp-app', version: '1.0.0'},
  {availableDisplayModes: ['inline']},
  {autoResize: true},
);

function applyToolResult(result: CallToolResult): void {
  for (const block of result.content ?? []) {
    if (
      block.type === 'resource' &&
      'text' in block.resource &&
      (block.resource.mimeType === A2UI_MIME_TYPE ||
        block.resource.mimeType === 'application/json+a2ui')
    ) {
      const messages = JSON.parse(block.resource.text) as ProcessableMessagePayload;
      processor.processMessages(messages);
    }
  }
}

const processor = new MessageProcessor([basicCatalog], async action => {
  const result = await app.callServerTool({
    name: action.name,
    arguments: action.context,
  });
  applyToolResult(result);
});

processor.onSurfaceCreated(surface => {
  render(html`<a2ui-surface .surface=${surface}></a2ui-surface>`, rootEl);
});

app.ontoolresult = params => {
  applyToolResult(params);
};

await app.connect();
```



如果你需要将界面面 `DataModel` 中的完整表单状态与显式的 `action.context` 条目一并包含（正如参考示例中的编辑器微应用在向 `smart_editor_apply` 提交滑块和复选框调整时所做的那样），请在操作回调中读取 `processor.getSurface(action.surfaceId)?.dataModel.get('/')` 并将其合并到 `arguments` 中。你也可以不使用 `@modelcontextprotocol/ext-apps`，直接使用底层的 JSON-RPC 2.0 `window.parent.postMessage` 协议；关于零封装参考实现，请参见参考示例中的 [`server/apps/src/src/main.ts`](https://github.com/a2ui-project/a2ui/blob/f7f75d31e24660c5f2db87618772c207532a8818/samples/community/mcp/a2ui-in-mcpapps/server/apps/src/src/main.ts)。

### 第 3 步：打包为单个自包含 HTML 文件

MCP Apps 在带有 `sandbox="allow-scripts"` 且没有基础服务端 URL 的 `srcdoc` iframe 中加载，因此外部 `<script src="...">`、`<link rel="stylesheet" href="...">` 或代码分割的 ES 模块分块无法解析相对路径。在从 `resources/read` 提供之前，请将渲染器和应用代码打包为一个独立的 HTML 文件：

#### Vite（Lit 或 React）

安装 [`vite-plugin-singlefile`](https://github.com/richardtallent/vite-plugin-singlefile)（`npm install -D vite vite-plugin-singlefile`）并在 `vite.config.ts` 中启用它，以便 `vite build` 将每个 JavaScript 和 CSS 资源直接内联到 `dist/index.html` 中：



```typescript
import {defineConfig} from 'vite';
import {viteSingleFile} from 'vite-plugin-singlefile';

export default defineConfig({
  plugins: [viteSingleFile()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
});
```



#### Angular CLI + esbuild

Angular 生产构建默认会生成分割的 ES 模块分块和 `<link rel="modulepreload">` 标签。请遵循参考示例中的 [`server/apps/inline.js`](https://github.com/a2ui-project/a2ui/blob/f7f75d31e24660c5f2db87618772c207532a8818/samples/community/mcp/a2ui-in-mcpapps/server/apps/inline.js)：运行 `ng build`，使用 `esbuild --bundle --format=esm` 将 `main.js` 打包为单个 ESM 文件，将 `<script type="module">` 和 `<style>` 块内联到 `index.html` 中，并移除 `<link rel="modulepreload">` 标签，以免 iframe 发出被阻止的相对请求。

---

## 高级注意事项

### 沙箱与内容安全策略约束

MCP App 运行在双重 iframe 沙箱中，其中内层 `srcdoc` 框架带有 `sandbox="allow-scripts"` 但没有 `allow-same-origin`。为此环境构建界面面时，请牢记三条浏览器约束：

1. 由于内层框架运行在不透明的 `null` 源（`window.location.origin === "null"`）下，`localStorage`、`sessionStorage`、`IndexedDB` 和 `document.cookie` 会抛出 `SecurityError`。请将瞬态 UI 状态存储在 A2UI 界面面 [数据模型](/concepts/data-binding/) 中，并通过 `tools/call` 将持久状态保存在 MCP 服务端上。
2. 当编写自定义 `window.addEventListener('message', ...)` 处理程序而不是使用来自 `@modelcontextprotocol/ext-apps` 的 `App` 时，请在信任传入的 JSON-RPC 消息之前检查 `event.source === window.parent`，并在已知外层宿主源时始终向 `window.parent.postMessage` 传递明确的目标源。
3. MCP App 宿主会强制执行严格的内容安全策略（`connect-src 'none'`，除非加入允许列表，否则外部媒体和字体会被阻止）。如果 `Image`、`Video` 或 `AudioPlayer` 等 A2UI 组件引用外部 HTTPS URL，请在从 `resources/read` 返回的 HTML 内容项上的 `_meta.ui.csp` 中声明这些源，以便外层沙箱代理将它们添加到框架的 CSP 标头中：



```json
{
  "contents": [
    {
      "uri": "ui://counter/app",
      "mimeType": "text/html;profile=mcp-app",
      "text": "<!doctype html><html>...</html>",
      "_meta": {
        "ui": {
          "csp": {
            "resourceDomains": ["https://images.example.com"],
            "connectDomains": []
          }
        }
      }
    }
  ]
}
```



### 与 MCP 宿主同步浅色和深色主题

`@a2ui/web_core` 中的 Basic Catalog 样式表使用 CSS `light-dark()` 定义其设计令牌（`--a2ui-color-background`、`--a2ui-color-surface`、`--a2ui-color-on-surface`、`--a2ui-color-primary` 和 `--a2ui-color-border`），并支持显式的 `.a2ui-light` 和 `.a2ui-dark` 根类。

要匹配外层 MCP 宿主的活动配色方案，而不仅仅是操作系统的默认方案，请在启动时应用 `app.getHostContext()` 报告的主题，并在每次 `ui/notifications/host-context-changed` 触发时更新它：



```typescript
function applyHostTheme(theme: string | undefined): void {
  const root = document.documentElement;
  root.classList.toggle('a2ui-dark', theme === 'dark');
  root.classList.toggle('a2ui-light', theme === 'light');
}

// Register before the existing await app.connect() call in src/main.ts:
app.onhostcontextchanged = context => {
  applyHostTheme(context.theme);
};

// After the existing await app.connect() call in src/main.ts resolves:
applyHostTheme(app.getHostContext()?.theme);
```



你还可以在应用的 CSS 中覆盖 `:root` 上的 `--a2ui-color-primary`、`--a2ui-border-radius` 或 `--a2ui-font-family-title`，以匹配你产品的排版和强调色板。

### 在返回工具结果之前验证服务端载荷

由于 A2UI JSON 消息在 MCP `CallToolResult` 载荷中传输，并在客户端的沙箱 iframe 内解析，无效的组件属性或缺失的子 ID 会在 iframe 内失败，而不是在服务端边界处失败。在从 `tools/call` 返回之前，请使用 A2UI Agent SDK 中的 `validatePayload`（Python 中为 `validate_payload`）在 MCP 服务端上验证生成或静态的消息数组。

Swift（`A2UISwiftCore` 和 `A2UISwiftUI`）和 Kotlin（`androidx.a2ui` 和 `androidx.a2ui.compose`）侧重于客户端渲染而非服务端生成，因此 Agent SDK 载荷验证在 TypeScript、Python 和 Dart 中可用：

#### TypeScript



```typescript
import {validatePayload} from '@a2ui/agent';
import {basicCatalog} from '@a2ui/web_core/v1_0';

// Throws A2uiValidationError if a v1.0 renderer holding basicCatalog would reject the messages.
validatePayload([basicCatalog], a2uiPayload);
```



#### Python



```python
from a2ui.core.basic_catalog import BasicCatalog
from a2ui.utils import validate_payload

# Raises A2uiValidationError if a v1.0 renderer holding BasicCatalog would reject the messages.
validate_payload([BasicCatalog("1.0")], a2ui_payload)
```



#### Dart



```dart
import 'package:a2ui_agent/a2ui_agent.dart';
import 'package:a2ui_core/a2ui_core.dart';

// Throws A2uiValidationError if a v1.0 renderer holding BasicCatalog.v1_0() would reject the messages.
final parsed = AgentToRendererMessagePayload.fromJson(
  a2uiPayload,
  protocolVersion: A2uiProtocolVersion.v1_0,
);
validatePayload([BasicCatalog.v1_0()], parsed.messages);
```



---

## 后续步骤

1. 在 [将 MCP Apps 嵌入 A2UI 界面面](/guides/mcp-apps-in-a2ui/) 中探索反向模式（使用 `McpApp` 将 `ui://` MCP App 小组件嵌入原生 A2UI 宿主）。
2. 在 [从 MCP 服务端提供 A2UI 布局](/guides/a2ui-over-mcp/) 中向原生 A2UI 宿主提供缓存的 `a2ui://` 布局模板和 `updateDataModel` 工具结果。
3. 在 [从 A2UI 调用 MCP 工具](/guides/mcp-catalog/) 中使用 `@a2ui/catalog-mcp` 和 `callMcpTool` 将 Web 界面面直接连接到 MCP 工具。4. 在[如何定义组件目录](/guides/defining-a-catalog/)和[编写通用 Web 组件](/guides/authoring-universal-components/)中，将自定义 Web 组件打包到嵌入式渲染器包中。