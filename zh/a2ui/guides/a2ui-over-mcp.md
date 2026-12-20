# 从 MCP 服务端提供 A2UI 布局

> 从 Model Context Protocol (MCP) 服务端提供可复用的 A2UI 布局模板和每次调用的数据更新。

规范 URL：https://a2ui.org/guides/a2ui-over-mcp/

**[Model Context Protocol (MCP)](https://modelcontextprotocol.io/)** 服务端可以通过将静态布局模板发布为 `a2ui://` 资源（`application/a2ui+json`），并从工具返回每次调用的 [`updateDataModel`](/specification/v1.0/schemas/#agent_to_renderer.json/$defs/UpdateDataModelMessage) 消息，来交付交互式 A2UI 界面面。

服务端无需在每次工具调用时重复组件树，而是通过 `resources/read` 发送一次布局，并在 `tools/call` 上仅返回 JSON 值。客户端按 URI 缓存布局，并在每次工具运行时更新界面面状态。

> **注意**
> 请参阅 [MCP 集成概览](/guides/mcp-overview/) 以比较全部四种 MCP 模式。如需配置 `@a2ui/catalog-mcp` 并从 Lit、React 或 Angular 界面面调用 MCP 工具，请参阅 [从 A2UI 调用 MCP 工具](/guides/mcp-catalog/)。如果你的 MCP 服务端提供的是沙箱化 HTML 小组件（`ui://`、`text/html;profile=mcp-app`）而非 A2UI JSON 消息，请参阅 [在 A2UI 界面面中嵌入 MCP 应用](/guides/mcp-apps-in-a2ui/)。有关规范性 v1.0 传输规范，请参阅 [MCP 扩展规范](/specification/v1.0-mcp-extension-specification/)（注意：下方可运行示例使用 `_meta.ui.resourceUri` 以兼容当前 `@a2ui/catalog-mcp` 版本，而 v1.0 规范将厂商前缀键 `_meta["org.a2ui/ui"]` 标准化）。

<video
  width="100%"
  height="auto"
  controls
  playsinline
  style={{
    display: 'block',
    aspectRatio: '16 / 9',
    objectFit: 'cover',
    borderRadius: '8px',
    marginBottom: '24px',
  }}
>
  <source src={`${baseUrl}/assets/guides-a2ui-over-mcp-tour.mp4`} type="video/mp4" />
  你的浏览器不支持 video 标签。
</video>

---

## 快速开始：运行文件系统示例

文件系统浏览器示例（[A2UI Labs](https://github.com/a2ui-project/labs) 中的 [`samples/a2ui-over-mcp-filesystem/`](https://github.com/a2ui-project/labs/tree/main/samples/a2ui-over-mcp-filesystem)）渲染一个 A2UI `v1.0` 界面面，其按钮通过 `callMcpTool` 调用参考 [文件系统 MCP 服务端](https://github.com/modelcontextprotocol/servers/tree/main/src/filesystem) 的工具。它展示了本指南的客户端一侧：一个带有 `basicCatalog` 和 `mcpCatalog` 的 Web 渲染器，用于调用 MCP 工具并将其结果写入数据模型。

文件系统服务端是标准 MCP 服务端，因此它不发布任何 `a2ui://` 模板。以下步骤将构建一个会发布模板的服务端。已从 A2UI 仓库中移除的 recipe 示例用 Python 和 A2UI `v0.9` 消息实现了该服务端，你仍然可以阅读[它的最后一个版本](https://github.com/a2ui-project/a2ui/tree/f7f75d31e24660c5f2db87618772c207532a8818/samples/community/mcp/a2ui-over-mcp-recipe/)。

### 前置条件

安装 Node.js 22.12 或更高版本并启用 Corepack（`corepack enable`），以便 `yarn` 使用示例所固定的版本。该示例安装已发布的 `@a2ui/*` 包，因此你无需先构建 A2UI 仓库。

### 启动示例

在 A2UI Labs 仓库克隆的根目录下，安装依赖并启动示例：



```bash
cd samples/a2ui-over-mcp-filesystem
yarn install
yarn dev
```



`yarn dev` 会启动两个进程。`mcp-proxy` 在示例的 `sample-files` 文件夹上运行文件系统 MCP 服务端，并通过 `127.0.0.1:8787` 上的 Streamable HTTP 进行中继。Vite 在 `http://localhost:5174` 上提供页面服务，并将 `/mcp` 代理到中继，因此页面和 MCP 服务端共享同一个源。

> **注意**
> 示例运行期间，页面可以调用所有文件系统工具，包括 `write_file`、`edit_file` 和 `move_file`。文件系统服务端的唯一边界是它所服务的文件夹，除非你将 `A2UI_FS_ROOT` 设置为其他文件夹，否则该文件夹为 `sample-files`。使用完毕后请停止示例。

### 在浏览器中尝试

打开 `http://localhost:5174`。页面会打开 `sample-files` 文件夹：

1. 点击一个文件夹行。该按钮调用 `list_directory_with_sizes`，组件目录函数 `split`、`regexCapture`、`transformData` 和 `updateDataModel` 将服务端的纯文本回答转换为数据模型中的行。
2. 点击一个文件行。该按钮调用 `read_text_file`，并通过 `targetDataPath` 将结果写入 `/currentFile`，右侧的查看器会渲染其文本。
3. 在 **Search in directory (glob)** 中输入诸如 `**/*.md` 的 glob，然后点击 **Search in directory**。该按钮会在当前文件夹下调用 `search_files`。

---

## 将布局模板与工具数据分离

通过 MCP 交付 A2UI 将界面拆分为缓存的呈现资源和每次调用的数据更新：

1. MCP 资源（`resources/read`）在 `a2ui://` URI 下以 MIME 类型 `application/a2ui+json` 发布静态组件布局（[`createSurface`](/specification/v1.0/schemas/#agent_to_renderer.json/$defs/CreateSurfaceMessage) 和 [`updateComponents`](/specification/v1.0/schemas/#agent_to_renderer.json/$defs/UpdateComponentsMessage)）。由于组件属性绑定到诸如 `/title` 和 `/cookTime` 的 JSON Pointer（参见[数据模型与数据绑定](/concepts/data-binding/)）而非硬编码值，客户端只需获取每个模板一次，并在多次调用中复用。
2. 工具元数据（`_meta.ui`）通过在工具描述符上设置 `resourceUri`（例如 `"a2ui://recipe-card"`）和 `mimeType`（`"application/a2ui+json"`），将工具与其布局资源关联起来；这些设置可位于 `tools/list` 中、`CallToolResult` 上，或两者兼有。当 `CallToolResult` 设置了 `_meta.ui.resourceUri` 时，其 URI 会覆盖工具描述符上声明的任何默认 URI。
3. 工具执行（`tools/call`）为当前请求计算值，并返回一个 `EmbeddedResource`（`mimeType: "application/a2ui+json"`），其中包含一条 [`updateDataModel`](/specification/v1.0/schemas/#agent_to_renderer.json/$defs/UpdateDataModelMessage) 消息，同时附带一段纯 `TextContent` 摘要，供仅支持文本的 MCP 宿主使用。
4. 客户端水合从本地缓存解析 `_meta.ui.resourceUri`（仅在缓存未命中时调用 `resources/read`），如果界面面尚未激活则初始化它，并应用 `updateDataModel` 载荷以更新绑定的组件。

下方的时序图展示了 MCP 客户端与 MCP 服务端如何交换这些消息：客户端为 `get_recipe_a2ui` 调用 `tools/call`，收到一个同时携带 `_meta.ui.resourceUri` 和内联 `updateDataModel` 资源的 `CallToolResult`，仅在模板尚未缓存时通过 `resources/read` 获取 `a2ui://recipe-card`，并将两个载荷都应用到其本地 `MessageProcessor`。



```mermaid
sequenceDiagram
  participant Client as MCP Client + A2UI Renderer
  participant Server as MCP Server

  Client->>Server: tools/call (get_recipe_a2ui)
  Server-->>Client: CallToolResult (updateDataModel + _meta.ui.resourceUri)
  opt Template not in local cache
    Client->>Server: resources/read (a2ui://recipe-card)
    Server-->>Client: TextResourceContents (createSurface + updateComponents)
  end
  Note over Client: Apply cached template (if surface is new) and updateDataModel
```



---

## 构建 A2UI MCP 服务端

以下三个步骤将通过 MCP 构建一个最小的 recipe-card 工具，并将其连接到 Web 渲染器。### 步骤 1：将布局模板公开为 MCP 资源

创建一个 JSON 数组，用于初始化 `recipe-card` 界面面，并声明其组件树，其中使用数据绑定而不是字面值。下面的示例使用 Basic Catalog，不过 A2UI 组件目录是领域特定的，你的模板可以面向客户端支持的任何自定义组件目录（参见[如何定义组件目录](/guides/defining-a-catalog/)）。

在 `v1.0` 中，协议消息设置 `"version": "1.0"`，数据绑定使用 `{"@path": "..."}`，组件 ID 遵循 UAX #31 标识符语法（例如 `main_column`），并且 `Text` 使用 Markdown 标题或 `"variant": "body" | "caption"`。在 `v0.9.1` 中，消息设置 `"version": "v0.9"`，数据绑定使用 `{"path": "..."}`，并且 `Text.variant` 包含标题变体，例如 `"h3"`。

#### v1.0



```json
[
  {
    "version": "1.0",
    "createSurface": {
      "surfaceId": "recipe-card",
      "catalogId": "https://a2ui.org/specification/v1_0/catalogs/basic/catalog.json"
    }
  },
  {
    "version": "1.0",
    "updateComponents": {
      "surfaceId": "recipe-card",
      "components": [
        {
          "id": "root",
          "component": "Card",
          "child": "main_column"
        },
        {
          "id": "main_column",
          "component": "Column",
          "children": ["recipe_title", "cook_time"]
        },
        {
          "id": "recipe_title",
          "component": "Text",
          "text": {"@path": "/title"}
        },
        {
          "id": "cook_time",
          "component": "Text",
          "text": {"@path": "/cookTime"},
          "variant": "caption"
        }
      ]
    }
  }
]
```



#### v0.9.1



```json
[
  {
    "version": "v0.9",
    "createSurface": {
      "surfaceId": "recipe-card",
      "catalogId": "https://a2ui.org/specification/v0_9/catalogs/basic/catalog.json"
    }
  },
  {
    "version": "v0.9",
    "updateComponents": {
      "surfaceId": "recipe-card",
      "components": [
        {
          "id": "root",
          "component": "Card",
          "child": "main-column"
        },
        {
          "id": "main-column",
          "component": "Column",
          "children": ["recipe-title", "cook-time"]
        },
        {
          "id": "recipe-title",
          "component": "Text",
          "text": {"path": "/title"},
          "variant": "h3"
        },
        {
          "id": "cook-time",
          "component": "Text",
          "text": {"path": "/cookTime"},
          "variant": "caption"
        }
      ]
    }
  }
]
```



从你的 MCP 服务端在 `a2ui://recipe-card` 下发布该 JSON 数组，MIME 类型为 `application/a2ui+json`：

#### TypeScript



```typescript
import {McpServer} from '@modelcontextprotocol/sdk/server/mcp.js';

const A2UI_MIME_TYPE = 'application/a2ui+json';
const RECIPE_CARD_URI = 'a2ui://recipe-card';

const server = new McpServer({name: 'recipe-server', version: '1.0.0'});

server.registerResource(
  'Recipe Card',
  RECIPE_CARD_URI,
  {
    description: 'Static A2UI recipe card layout template.',
    mimeType: A2UI_MIME_TYPE,
  },
  async () => ({
    contents: [
      {
        uri: RECIPE_CARD_URI,
        mimeType: A2UI_MIME_TYPE,
        text: JSON.stringify(recipeCardTemplate),
      },
    ],
  }),
);
```



#### Python



```python
import json
from mcp import types
from mcp.server.lowlevel import Server
from mcp.server.lowlevel.helper_types import ReadResourceContents

A2UI_MIME_TYPE = "application/a2ui+json"
RECIPE_CARD_URI = "a2ui://recipe-card"

app = Server("recipe-server")

# Requires mcp<2 (pip install "mcp>=1.20,<2") for the 1.x low-level Server decorators.
@app.list_resources()
async def list_resources() -> list[types.Resource]:
    return [
        types.Resource(
            uri=RECIPE_CARD_URI,
            name="Recipe Card",
            mimeType=A2UI_MIME_TYPE,
            description="Static A2UI recipe card layout template.",
        )
    ]

@app.read_resource()
async def read_resource(uri: str) -> list[ReadResourceContents]:
    if str(uri) == RECIPE_CARD_URI:
        return [
            ReadResourceContents(
                content=json.dumps(recipe_card_template),
                mime_type=A2UI_MIME_TYPE,
            )
        ]
    raise ValueError(f"Unknown resource: {uri}")
```



### 步骤 2：关联工具并返回数据模型更新

将 `_meta.ui` 附加到 `get_recipe_a2ui` 工具，并返回一个 `EmbeddedResource`（`mimeType: "application/a2ui+json"`），其中携带针对 `"surfaceId": "recipe-card"` 的 `updateDataModel` 消息。在同一个 `content` 数组中包含一个 `TextContent` 项，这样即使 MCP 客户端没有 A2UI 渲染器，也仍能收到可读的摘要。

以下是编码在工具 `EmbeddedResource.resource.text` 内的 `updateDataModel` 载荷：

#### v1.0



```json
[
  {
    "version": "1.0",
    "updateDataModel": {
      "surfaceId": "recipe-card",
      "path": "/",
      "value": {
        "title": "Herb-Crusted Baked Salmon",
        "cookTime": "18 mins"
      }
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
      "surfaceId": "recipe-card",
      "path": "/",
      "value": {
        "title": "Herb-Crusted Baked Salmon",
        "cookTime": "18 mins"
      }
    }
  }
]
```



使用 `_meta.ui.resourceUri` 注册 `get_recipe_a2ui`，并返回 `CallToolResult`：

#### TypeScript



```typescript
import {z} from 'zod';

server.registerTool(
  'get_recipe_a2ui',
  {
    title: 'Get Recipe A2UI',
    description: 'Returns recipe data and links to the recipe-card template.',
    inputSchema: {
      cookingStyle: z.array(z.string()).optional(),
      protein: z.array(z.string()).optional(),
    },
    _meta: {
      ui: {
        resourceUri: RECIPE_CARD_URI,
        mimeType: A2UI_MIME_TYPE,
      },
    },
  },
  async ({cookingStyle, protein}) => {
    const style = cookingStyle?.[0] ?? 'Baked';
    const item = protein?.[0] ?? 'Salmon';
    const recipe = lookupRecipe(style, item);

    const dataModelUpdate = [
      {
        version: '1.0',
        updateDataModel: {
          surfaceId: 'recipe-card',
          path: '/',
          value: {
            title: recipe.title,
            cookTime: recipe.cookTime,
          },
        },
      },
    ];

    return {
      content: [
        {type: 'text', text: `Generated recipe: ${recipe.title}`},
        {
          type: 'resource',
          resource: {
            uri: `${RECIPE_CARD_URI}/data`,
            mimeType: A2UI_MIME_TYPE,
            text: JSON.stringify(dataModelUpdate),
          },
        },
      ],
      _meta: {
        ui: {
          resourceUri: RECIPE_CARD_URI,
          mimeType: A2UI_MIME_TYPE,
        },
      },
    };
  },
);
```



#### Python



```python
from typing import Any

@app.list_tools()
async def list_tools() -> list[types.Tool]:
    return [
        types.Tool(
            name="get_recipe_a2ui",
            title="Get Recipe A2UI",
            description="Returns recipe data and links to the recipe-card template.",
            inputSchema={
                "type": "object",
                "properties": {
                    "cookingStyle": {"type": "array", "items": {"type": "string"}},
                    "protein": {"type": "array", "items": {"type": "string"}},
                },
            },
            _meta={
                "ui": {
                    "resourceUri": RECIPE_CARD_URI,
                    "mimeType": A2UI_MIME_TYPE,
                }
            },
        )
    ]

@app.call_tool()
async def handle_call_tool(
    name: str, arguments: dict[str, Any]
) -> types.CallToolResult:
    if name != "get_recipe_a2ui":
        raise ValueError(f"Unknown tool: {name}")

    style = (arguments.get("cookingStyle") or ["Baked"])[0]
    protein = (arguments.get("protein") or ["Salmon"])[0]
    recipe = lookup_recipe(style, protein)

    data_model_update = [
        {
            "version": "1.0",
            "updateDataModel": {
                "surfaceId": "recipe-card",
                "path": "/",
                "value": {
                    "title": recipe["title"],
                    "cookTime": recipe["cookTime"],
                },
            },
        }
    ]

    return types.CallToolResult(
        content=[
            types.TextContent(
                type="text",
                text=f"Generated recipe: {recipe['title']}",
            ),
            types.EmbeddedResource(
                type="resource",
                resource=types.TextResourceContents(
                    uri=f"{RECIPE_CARD_URI}/data",
                    mimeType=A2UI_MIME_TYPE,
                    text=json.dumps(data_model_update),
                ),
            ),
        ],
        _meta={
            "ui": {
                "resourceUri": RECIPE_CARD_URI,
                "mimeType": A2UI_MIME_TYPE,
            }
        },
    )
```



### 步骤 3：连接客户端并填充界面面

在 Web 客户端上，一旦你将 `MessageProcessor` 传递给 `configureMcpCatalog`，`@a2ui/catalog-mcp` 中的 [`callMcpTool`](/guides/mcp-catalog/#mcp_catalog.json/functions/callMcpTool) 就会自动处理模板发现、URI 缓存和消息转发。在 `v1.0` 中，将 `mcpCatalog` 与 `basicCatalog` 一起注册；在 `v0.9.1` 中（其中每个界面面绑定到单个组件目录），将 `CallMcpToolImplementation` 组合为 `'0.9'` `Catalog` 并传递 `defaultVersion: 'v0.9'`：

#### v1.0



```typescript
import {configureMcpCatalog, mcpCatalog} from '@a2ui/catalog-mcp';
import {basicCatalog, MessageProcessor} from '@a2ui/web_core/v1_0';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';

const mcpClient = new Client({name: 'recipe-web-client', version: '1.0.0'});
// Connect mcpClient to your StreamableHTTPClientTransport or SSEClientTransport.

const processor = new MessageProcessor([basicCatalog, mcpCatalog]);
configureMcpCatalog({
  getMcpClientForTool: () => mcpClient,
  processor,
});
```



#### v0.9.1



```typescript
import {CallMcpToolImplementation, configureMcpCatalog} from '@a2ui/catalog-mcp';
import {basicCatalog, Catalog, MessageProcessor} from '@a2ui/web_core/v0_9';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';

const mcpClient = new Client({name: 'recipe-web-client', version: '1.0.0'});
// Connect mcpClient to your StreamableHTTPClientTransport or SSEClientTransport.

const v09Catalog = new Catalog(
  basicCatalog.id,
  '0.9',
  [...basicCatalog.components.values()],
  [...basicCatalog.functions.values(), CallMcpToolImplementation],
);
const processor = new MessageProcessor([v09Catalog]);
configureMcpCatalog({
  getMcpClientForTool: () => mcpClient,
  processor,
  defaultVersion: 'v0.9',
});
```



随后，交互式 A2UI 组件（例如另一个界面面上的 **Get Recipe** 按钮）可以通过 `callMcpTool` 直接调用 `get_recipe_a2ui`：

#### v1.0



```json
{
  "id": "submit_button",
  "component": "Button",
  "child": "submit_button_text",
  "variant": "primary",
  "action": {
    "functionCall": {
      "@call": "callMcpTool",
      "catalogId": "https://a2ui.org/specification/v1_0/catalogs/mcp/catalog.json",
      "args": {
        "name": "get_recipe_a2ui",
        "arguments": {
          "cookingStyle": {"@path": "/cookingStyle"},
          "protein": {"@path": "/protein"}
        }
      }
    }
  }
}
```



#### v0.9.1



```json
{
  "id": "submit-button",
  "component": "Button",
  "child": "submit-button-text",
  "variant": "primary",
  "action": {
    "functionCall": {
      "call": "callMcpTool",
      "args": {
        "name": "get_recipe_a2ui",
        "arguments": {
          "cookingStyle": {"path": "/cookingStyle"},
          "protein": {"path": "/protein"}
        }
      }
    }
  }
}
```



当 `callMcpTool` 执行时，它会读取 `_meta.ui.resourceUri`，在首次使用时获取并缓存 `a2ui://recipe-card`（如果 `recipe-card` 已处于活动状态，则跳过 `createSurface`），并将内联的 `updateDataModel` 消息转发给 `processor`。有关 Lit、React 和 Angular 的设置细节，请参见[从 A2UI 调用 MCP 工具](/guides/mcp-catalog/)。

---

## 生产服务端实践

### 使用 Agent SDK 验证服务端载荷

在从 MCP 服务端提供静态模板或生成的工具载荷之前，使用 A2UI Agent SDK 针对目标组件目录验证它们。`validatePayload`（Python 中为 `validate_payload`）会像渲染器一样检查消息模式、组件属性和界面面树拓扑（例如缺少根节点或未解析的子 ID）。

Swift（`A2UISwiftCore` 和 `A2UISwiftUI`）和 Kotlin（`androidx.a2ui` 和 `androidx.a2ui.compose`）面向客户端渲染，而不是服务端智能体生成，因此 Agent SDK 验证在 TypeScript、Python 和 Dart 中提供：

#### TypeScript



```typescript
import {validatePayload} from '@a2ui/agent';
import {basicCatalog} from '@a2ui/web_core/v1_0';

// Throws A2uiValidationError if a v1.0 renderer holding basicCatalog would reject the payload.
validatePayload([basicCatalog], a2uiPayload);
```



#### Python



```python
from a2ui.core.basic_catalog import BasicCatalog
from a2ui.utils import validate_payload

# Raises A2uiValidationError if a v1.0 renderer holding BasicCatalog would reject the payload.
validate_payload([BasicCatalog("1.0")], a2ui_payload)
```



#### Dart



```dart
import 'package:a2ui_agent/a2ui_agent.dart';
import 'package:a2ui_core/a2ui_core.dart';

// Throws A2uiValidationError if a v1.0 renderer holding BasicCatalog.v1_0() would reject the payload.
final parsed = AgentToRendererMessagePayload.fromJson(
  a2uiPayload,
  protocolVersion: A2uiProtocolVersion.v1_0,
);
validatePayload([BasicCatalog.v1_0()], parsed.messages);
```



有关提示生成、流式解析器以及使用 `RendererState` 跨轮次进行有状态验证的内容，请参见[如何将 A2UI 集成到智能体中](/guides/agent-integration/)。

### 控制 LLM 上下文可见性

当 LLM 宿主编排你的 MCP 工具调用时，将 MCP 资源 `annotations`（`audience`）附加到 `EmbeddedResource`，以控制原始 A2UI JSON 是否在后续轮次进入模型的对话上下文：

#### TypeScript



```typescript
const uiResource = {
  type: 'resource' as const,
  resource: {
    uri: 'a2ui://recipe-card/data',
    mimeType: 'application/a2ui+json',
    text: JSON.stringify(dataModelUpdate),
  },
  // Render for the user while keeping raw A2UI JSON out of the LLM context window.
  annotations: {
    audience: ['user' as const],
  },
};
```



#### Python



```python
ui_resource = types.EmbeddedResource(
    type="resource",
    resource=types.TextResourceContents(
        uri="a2ui://recipe-card/data",
        mimeType="application/a2ui+json",
        text=json.dumps(data_model_update),
    ),
    # Render for the user while keeping raw A2UI JSON out of the LLM context window.
    annotations=types.Annotations(audience=["user"]),
)
```



| `audience` 值 | 建议的宿主行为                                                                                           |
| ---------------- | ---------------------------------------------------------------------------------------------------------------- |
| _（省略）_      | 对用户的渲染器和 LLM 均可见。                                                                 |
| `["user"]`       | 为用户渲染；编排 LLM 的宿主应从模型上下文窗口中排除原始 JSON（提示）。 |
| `["assistant"]`  | 用于 LLM 后续推理；宿主级 A2UI 桥接应在客户端跳过渲染。               |

---

## 通过 MCP 的完整双向 A2UI 传输

在上面的步骤 1 到 3 中，UI 按钮通过 `callMcpTool` 直接调用领域 MCP 工具（`get_recipe_a2ui`）。当应用程序改为使用 MCP 作为其唯一的智能体到渲染器传输通道（没有单独的 A2A 或 AG-UI 通道）时，客户端还会向服务端通告其支持的组件目录，并通过专用 MCP 工具转发通用的 `action.event` 和渲染器错误载荷。

### 协商支持的组件目录

当 MCP 服务端支持多个组件目录或协议版本时，客户端会通告其渲染器可以显示哪些组件目录（`v1.0` 中的 [`renderer_capabilities.json`](/specification/v1.0/schemas/#renderer_capabilities.json)，`v0.9.1` 中的 `client_capabilities.json`）。在 Web 客户端上，`processor.getRendererCapabilities({versions: ['1.0']})` 会根据注册在 `MessageProcessor` 上的组件目录构建此能力对象。

#### 通过 MCP 初始化的有状态会话

由于 MCP 会话默认是有状态的，请在 `initialize` 握手期间于 `params.capabilities.a2ui` 中声明一次 A2UI 能力，并将其存储在服务端以供会话生命周期使用：

#### v1.0



```json
{
  "jsonrpc": "2.0",
  "method": "initialize",
  "id": "init-123",
  "params": {
    "protocolVersion": "2025-11-25",
    "clientInfo": {
      "name": "a2ui-enabled-client",
      "version": "1.0.0"
    },
    "capabilities": {
      "a2ui": {
        "rendererCapabilities": {
          "1.0": {
            "supportedCatalogIds": [
              "https://a2ui.org/specification/v1_0/catalogs/basic/catalog.json",
              "https://a2ui.org/specification/v1_0/catalogs/mcp/catalog.json"
            ]
          }
        }
      }
    }
  }
}
```



#### v0.9.1

[`client_capabilities.json`](/specification/v0.9.1/schemas/#client_capabilities.json) 要求提供 `"v0.9.1"` 条目。`"v0.9"` 条目是可选的，并为仅读取 `"v0.9"` 的 MCP 服务端重复相同的能力。



```json
{
  "jsonrpc": "2.0",
  "method": "initialize",
  "id": "init-123",
  "params": {
    "protocolVersion": "2025-11-25",
    "clientInfo": {
      "name": "a2ui-enabled-client",
      "version": "1.0.0"
    },
    "capabilities": {
      "a2ui": {
        "clientCapabilities": {
          "v0.9.1": {
            "supportedCatalogIds": [
              "https://a2ui.org/specification/v0_9/catalogs/basic/catalog.json"
            ]
          },
          "v0.9": {
            "supportedCatalogIds": [
              "https://a2ui.org/specification/v0_9/catalogs/basic/catalog.json"
            ]
          }
        }
      }
    }
  }
}
```



#### 通过每次调用元数据的无状态服务端

当 HTTP MCP 服务端在没有会话状态的情况下处理每个请求时，请在各个 `tools/call` 请求的 `params._meta.a2ui` 中传递相同的能力对象：

#### v1.0



```json
{
  "jsonrpc": "2.0",
  "method": "tools/call",
  "id": "call-123",
  "params": {
    "name": "generate_report",
    "arguments": {"date": "2026-03-01"},
    "_meta": {
      "a2ui": {
        "rendererCapabilities": {
          "1.0": {
            "supportedCatalogIds": [
              "https://a2ui.org/specification/v1_0/catalogs/basic/catalog.json"
            ]
          }
        }
      }
    }
  }
}
```#### v0.9.1

如 `initialize` 请求中所述，可选的 `"v0.9"` 条目重复了必需的 `"v0.9.1"` 条目，适用于仅读取 `"v0.9"` 的 MCP 服务端。



```json
{
  "jsonrpc": "2.0",
  "method": "tools/call",
  "id": "call-123",
  "params": {
    "name": "generate_report",
    "arguments": {"date": "2026-03-01"},
    "_meta": {
      "a2ui": {
        "clientCapabilities": {
          "v0.9.1": {
            "supportedCatalogIds": [
              "https://a2ui.org/specification/v0_9/catalogs/basic/catalog.json"
            ]
          },
          "v0.9": {
            "supportedCatalogIds": [
              "https://a2ui.org/specification/v0_9/catalogs/basic/catalog.json"
            ]
          }
        }
      }
    }
  }
}
```



### 将用户操作和客户端错误作为 MCP 工具转发

当组件使用 `functionCall` 与 `callMcpTool`（如步骤 3 中所示）时，客户端会直接调用目标 MCP 工具。或者，组件可以发出 A2UI [`action`](/specification/v1.0/schemas/#renderer_to_agent.json/properties/action) 事件（参见[操作与函数](/concepts/actions-and-functions/)），宿主应用可以将用户操作和渲染器 [`error`](/specification/v1.0/schemas/#renderer_to_agent.json/properties/error) 事件都转发到服务端上的专用 MCP 工具。

#### 将 `action.event` 载荷转发到 `a2ui_action`

在 `Button` 上声明一个 `action.event`，其中包含数据绑定的 `context` 条目：

#### v1.0



```json
{
  "id": "confirm_button",
  "component": "Button",
  "child": "confirm_button_text",
  "action": {
    "event": {
      "name": "confirm_booking",
      "context": {
        "start": {"@path": "/dates/start"},
        "end": {"@path": "/dates/end"}
      }
    }
  }
}
```



#### v0.9.1



```json
{
  "id": "confirm-button",
  "component": "Button",
  "child": "confirm-button-text",
  "action": {
    "event": {
      "name": "confirm_booking",
      "context": {
        "start": {"path": "/dates/start"},
        "end": {"path": "/dates/end"}
      }
    }
  }
}
```



点击时，渲染器会针对界面面 `DataModel` 解析 `/dates/start` 和 `/dates/end`，并发出一个包含全部五个必需字段（`name`、`surfaceId`、`sourceComponentId`、`timestamp` 和 `context`）的操作。你的 MCP 客户端会将这些字段作为参数转发给 `a2ui_action` 工具：



```json
{
  "jsonrpc": "2.0",
  "method": "tools/call",
  "id": "call-456",
  "params": {
    "name": "a2ui_action",
    "arguments": {
      "name": "confirm_booking",
      "surfaceId": "booking-surface",
      "sourceComponentId": "confirm_button",
      "timestamp": "2026-03-20T12:00:00Z",
      "context": {
        "start": "2026-03-20",
        "end": "2026-03-25"
      }
    }
  }
}
```



在服务端的 `a2ui_action` 工具模式中声明全部五个必需参数（以及可选的 `userMessage` 和 `metadata`），以免进行模式校验的 MCP SDK 剥离字段，并将 `visibility: ['app']` 标记为对宿主隐藏，使其对语言模型不可见：

#### TypeScript



```typescript
import {z} from 'zod';

server.registerTool(
  'a2ui_action',
  {
    title: 'A2UI Action',
    description: 'Handles user actions emitted by A2UI surfaces.',
    inputSchema: {
      name: z.string(),
      surfaceId: z.string(),
      sourceComponentId: z.string(),
      timestamp: z.string(),
      context: z.record(z.string(), z.unknown()),
      userMessage: z.string().optional(),
      metadata: z.record(z.string(), z.unknown()).optional(),
    },
    _meta: {
      'org.a2ui/ui': {visibility: ['app']},
      ui: {visibility: ['app']},
    },
  },
  async ({name, surfaceId, context}) => {
    if (name === 'confirm_booking') {
      return {
        content: [
          {
            type: 'text',
            text: `Booking confirmed on ${surfaceId}: ${String(context.start)} to ${String(context.end)}`,
          },
        ],
      };
    }
    throw new Error(`Unknown action: ${name}`);
  },
);
```



#### Python



```python
# In @app.list_tools(), declare the tool with every action field and keep it
# hidden from language models:
types.Tool(
    name="a2ui_action",
    title="A2UI Action",
    description="Handles user actions emitted by A2UI surfaces.",
    inputSchema={
        "type": "object",
        "properties": {
            "name": {"type": "string"},
            "surfaceId": {"type": "string"},
            "sourceComponentId": {"type": "string"},
            "timestamp": {"type": "string"},
            "context": {"type": "object"},
            "userMessage": {"type": "string"},
            "metadata": {"type": "object"},
        },
        "required": [
            "name",
            "surfaceId",
            "sourceComponentId",
            "timestamp",
            "context",
        ],
    },
    _meta={
        "org.a2ui/ui": {"visibility": ["app"]},
        "ui": {"visibility": ["app"]},
    },
)

# Then handle it in @app.call_tool():
if name == "a2ui_action":
    action_name = arguments["name"]
    surface_id = arguments["surfaceId"]
    context = arguments["context"]
    if action_name == "confirm_booking":
        return types.CallToolResult(
            content=[
                types.TextContent(
                    type="text",
                    text=(
                        f"Booking confirmed on {surface_id}:"
                        f" {context['start']} to {context['end']}"
                    ),
                )
            ]
        )
    raise ValueError(f"Unknown action: {action_name}")
```



#### 将校验错误和运行时错误转发到 `a2ui_error`

在 `MessageProcessorOptions` 中传入 `errorHandler`（或调用 `processor.processMessagesWithErrors`）以处理入站校验失败，并订阅 `surface.onError` 以处理运行时表达式失败，将错误字段转发给 `a2ui_error` 工具，以便服务端记录失败或返回修正后的载荷：



```json
{
  "jsonrpc": "2.0",
  "method": "tools/call",
  "id": "call-789",
  "params": {
    "name": "a2ui_error",
    "arguments": {
      "code": "VALIDATION_FAILED",
      "surfaceId": "booking-surface",
      "path": "/components/0/text",
      "message": "Expected string or DynamicString for Text.text."
    }
  }
}
```



---

## 后续步骤

1. 在[从 A2UI 调用 MCP 工具](/guides/mcp-catalog/)中配置 `@a2ui/catalog-mcp`、`callMcpTool` 和客户端数据函数（`transformData`、`split`、`regexCapture`）。
2. 在[在 A2UI 界面面中嵌入 MCP 应用](/guides/mcp-apps-in-a2ui/)中，将沙箱化的 HTML MCP 应用（`ui://`）嵌入 A2UI 界面面。
3. 在[在 MCP 应用中渲染 A2UI](/guides/a2ui-in-mcp-apps/)中，在独立的 MCP 应用 iframe 内渲染 A2UI 界面面。
4. 在 [A2UI Labs](https://github.com/a2ui-project/labs/tree/main/samples) 中探索可运行的 MCP 示例。