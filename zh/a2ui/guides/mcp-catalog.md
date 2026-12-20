# 从 A2UI 调用 MCP 工具

> 将 A2UI v1.0 Web 界面面连接到模型上下文协议（MCP）工具，并使用 @a2ui/catalog-mcp 塑造工具响应。

规范 URL：https://a2ui.org/guides/mcp-catalog/

`@a2ui/catalog-mcp` 包将 A2UI v1.0 或更高版本的 Web 界面面直接连接到 **[模型上下文协议（MCP）](https://modelcontextprotocol.io/)** 服务端，使按钮、输入框和界面面操作能够调用 MCP 工具，并将其 JSON 或文本结果直接写入界面面[数据模型](/concepts/data-binding/)，而无需等待智能体的另一次往返。

> **注意**
  请参阅 [MCP 集成概览](/guides/mcp-overview/)，比较调用无头 MCP 工具与
  提供可复用的 `a2ui://` 布局（[从 MCP 服务端提供 A2UI 布局](/guides/a2ui-over-mcp/)）、
  嵌入沙箱化的 `ui://` HTML 应用（[在 A2UI 界面面中嵌入 MCP 应用](/guides/mcp-apps-in-a2ui/)），
  或将 A2UI 打包进 MCP 应用（[在 MCP 应用中渲染 A2UI](/guides/a2ui-in-mcp-apps/)）。

---

## 快速设置

设置 `@a2ui/catalog-mcp` 需要三个步骤。

### 安装包

将 `@a2ui/catalog-mcp` 与 `@a2ui/web_core`、`lit` 以及 MCP TypeScript SDK 一起安装：



```bash
npm install @a2ui/catalog-mcp @a2ui/web_core lit @modelcontextprotocol/sdk
```



`@a2ui/web_core` 和 `lit` 是 peer 依赖，因此你的渲染器和组件目录共享一份 A2UI 核心类，而 `@modelcontextprotocol/sdk` 提供连接到你的服务端的 MCP `Client`。

### 在应用中注册组件目录

将 MCP `Client` 连接到你的服务端，将 `mcpCatalog` 与 `basicCatalog`（或你自己的组件目录）一起传递给 `MessageProcessor`，并调用 `configureMcpCatalog`：

#### Lit



```ts
import {configureMcpCatalog, mcpCatalog} from '@a2ui/catalog-mcp';
import {basicCatalog, MessageProcessor} from '@a2ui/web_core/v1_0';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StreamableHTTPClientTransport} from '@modelcontextprotocol/sdk/client/streamableHttp.js';

// 1. Connect to your MCP server.
const mcpClient = new Client({name: 'my-web-app', version: '1.0.0'});
await mcpClient.connect(new StreamableHTTPClientTransport(new URL('http://localhost:8000/mcp')));

// 2. Register mcpCatalog alongside basicCatalog.
const processor = new MessageProcessor([basicCatalog, mcpCatalog], action => {
  console.log('Action dispatched:', action);
});

// 3. Tell the catalog how to reach your MCP client and message processor.
configureMcpCatalog({
  getMcpClientForTool: () => mcpClient,
  processor,
});
```



#### React



```ts
import {configureMcpCatalog, mcpCatalog} from '@a2ui/catalog-mcp';
import {type ReactCatalogComponent} from '@a2ui/react';
import {basicCatalog, MessageProcessor} from '@a2ui/web_core/v1_0';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StreamableHTTPClientTransport} from '@modelcontextprotocol/sdk/client/streamableHttp.js';

// 1. Connect to your MCP server.
const mcpClient = new Client({name: 'my-web-app', version: '1.0.0'});
await mcpClient.connect(new StreamableHTTPClientTransport(new URL('http://localhost:8000/mcp')));

// 2. Register mcpCatalog alongside basicCatalog.
const processor = new MessageProcessor<ReactCatalogComponent>(
  [basicCatalog, mcpCatalog],
  action => {
    console.log('Action dispatched:', action);
  },
);

// 3. Tell the catalog how to reach your MCP client and message processor.
configureMcpCatalog({
  getMcpClientForTool: () => mcpClient,
  processor,
});
```



#### Angular



```ts
import {ApplicationConfig, inject, provideEnvironmentInitializer} from '@angular/core';
import {A2uiRendererService, AngularCatalog, BasicCatalog, provideA2UI} from '@a2ui/angular';
import {configureMcpCatalog, mcpCatalog} from '@a2ui/catalog-mcp';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StreamableHTTPClientTransport} from '@modelcontextprotocol/sdk/client/streamableHttp.js';

const mcpClient = new Client({name: 'my-web-app', version: '1.0.0'});
await mcpClient.connect(new StreamableHTTPClientTransport(new URL('http://localhost:8000/mcp')));

const mcpAngularCatalog = new AngularCatalog(
  mcpCatalog.id,
  mcpCatalog.protocolVersion,
  [...mcpCatalog.components.values()],
  [...mcpCatalog.functions.values()],
);

export const appConfig: ApplicationConfig = {
  providers: [
    provideA2UI(() => ({
      catalogs: [inject(BasicCatalog), mcpAngularCatalog],
    })),
    provideEnvironmentInitializer(() => {
      configureMcpCatalog({
        getMcpClientForTool: () => mcpClient,
        processor: inject(A2uiRendererService).processor,
      });
    }),
  ],
};
```



`getMcpClientForTool` 接收正在调用的工具名称，并返回执行该工具的 MCP 客户端。当你的应用连接到一个 MCP 服务端时，为每次调用返回该客户端；对于多个服务端，请参阅[高级配置和故障排除](#advanced-configuration-and-troubleshooting)。

### 与你的智能体共享组件目录模式

将 [MCP 组件目录模式](#mcp_catalog.json) 包含在你的智能体设置中，以便它知道如何发出 MCP 工具调用和 `McpApp` 组件：

1. 在构建智能体的提示词和模式验证器时，将 `@a2ui/catalog-mcp/catalog.json`（或在非 Node 后端上使用 [`catalogs/mcp/v1/catalog.json`](https://github.com/a2ui-project/a2ui/blob/main/catalogs/mcp/v1/catalog.json)）与你的组件目录一起加载。
2. 在 `supportedCatalogIds` 中声明 MCP 组件目录 ID（`https://a2ui.org/specification/v1_0/catalogs/mcp/catalog.json`，导出为 `mcpCatalog.id` 和 `MCP_CATALOG_ID`）。调用 `processor.getRendererCapabilities({versions: ['1.0']})` 会自动包含所有已注册的组件目录。

你现在可以从 UI 调用 MCP 工具了。如果你还嵌入 `McpApp` HTML 小组件，请完成[在 A2UI 界面面中嵌入 MCP 应用](/guides/mcp-apps-in-a2ui/#serve-the-sandbox-files)中的额外沙箱文件步骤。

---

## 从 UI 调用 MCP 工具

当用户点击按钮或在字段中输入时，A2UI 组件可以调用 MCP 工具。由于浏览器通过 [`callMcpTool`](#mcp_catalog.json/functions/callMcpTool) 调用你的 MCP 服务端，界面面会立即更新，无需智能体的另一次轮次。

### 将工具输出存储在数据路径

调用工具最简单的方式是传递 `targetDataPath`。当工具完成时，`callMcpTool` 会将响应对象写入界面面数据模型中的该路径，以便你的组件可以直接绑定到它。

例如，来自 [`mcp-json-tool-result.json`](https://github.com/a2ui-project/a2ui/blob/main/catalogs/mcp/v1/examples/mcp-json-tool-result.json) 的这个按钮操作使用 `/repository` 处的值调用 `list_issues`，并将响应写入 `/issueResponse`：



```json
{
  "@call": "callMcpTool",
  "catalogId": "https://a2ui.org/specification/v1_0/catalogs/mcp/catalog.json",
  "args": {
    "name": "list_issues",
    "arguments": {"repository": {"@path": "/repository"}},
    "targetDataPath": "/issueResponse"
  }
}
```



同一界面面（`"version": "1.0"`）上的组件随后可以绑定到 `/issueResponse/structuredContent/issues`（当服务端返回结构化内容时）、`/issueResponse/json`（当工具返回 JSON 文本时）或 `/issueResponse/text`（用于纯文本）。

<details>
<summary>响应对象字段、错误处理和快速输入保护</summary>

`callMcpTool` 写入（并返回）一个包含以下字段的对象：

| 字段               | 内容                                                                                                                               |
| :------------------ | :------------------------------------------------------------------------------------------------------------------------------------- |
| `structuredContent` | MCP 服务端返回的结构化数据对象（当服务端包含时）。                                                       |
| `json`              | 当 `text` 是 JSON 对象或数组时解析出的 JSON 值（或当工具返回多个文本块时，解析出的 JSON 块数组）。 |
| `text`              | 工具结果中的所有 `text` 内容块，用 `\n` 连接。                                                                      |
| `toolName`          | 运行的工具名称。                                                                                                             |
| `toolInput`         | 发送给工具的已解析参数。                                                                                                   |
| `toolResult`        | 来自服务端的原始 MCP `CallToolResult`。                                                                                              |

如果工具调用失败或返回 `isError: true`，`callMcpTool` 会抛出 `A2uiExpressionError` 并保持数据模型不变。

当多个调用同时写入同一个 `targetDataPath` 时（例如搜索框在用户输入时调用工具），只有最新的调用会写入其结果。来自较早调用的较慢响应会被忽略，因此过时的结果永远不会覆盖较新的结果。为每个独立的 UI 功能分配各自的 `targetDataPath`，以便不相关的调用不会相互取消写入。

</details>

### 过滤和重塑 JSON 结果

当 MCP 工具返回的字段或行数超过你的 UI 所需时，将 `callMcpTool` 与 `transformData`（一个 [JMESPath](https://jmespath.org/specification.html) 查询）和 `updateDataModel` 链接起来：



```json
{
  "@call": "updateDataModel",
  "catalogId": "https://a2ui.org/specification/v1_0/catalogs/mcp/catalog.json",
  "args": {
    "updates": {
      "@call": "transformData",
      "catalogId": "https://a2ui.org/specification/v1_0/catalogs/mcp/catalog.json",
      "args": {
        "jmespath": "{\"/issues\": json[?state == 'open'].{number: to_string(number), title: title}}",
        "data": {
          "@call": "callMcpTool",
          "catalogId": "https://a2ui.org/specification/v1_0/catalogs/mcp/catalog.json",
          "args": {
            "name": "list_issues",
            "arguments": {"repository": {"@path": "/repository"}}
          }
        }
      }
    }
  }
}
```



从最内层调用向外读取：

1. `callMcpTool` 运行 `list_issues` 并返回包含 `json` 的响应对象。
2. `transformData` 仅保留未解决的问题，选择 `{number, title}`，并将结果包装在 `{"/issues": [...]}` 中。
3. `updateDataModel` 将 `/issues` 写入界面面数据模型，更新任何绑定到 `/issues` 的组件。

请注意，快速输入保护仅适用于 `callMcpTool` 上的 `targetDataPath`，而不适用于 `updateDataModel`。对于每次按键都会触发的输入，请直接绑定到 `targetDataPath`。### 解析纯文本工具输出

某些 MCP 服务端返回的是面向语言模型的纯文本（例如 `Title: ...\nURL: ...` 块），而不是 JSON。组件目录中包含 `split` 和 `regexCapture`，因此 A2UI 载荷可以在将行和字段传递给 `transformData` 和 `updateDataModel` 之前先提取它们，而无需在宿主应用中添加针对每个工具的解析代码。宿主应用仍然通过 `getMcpClientForTool` 选择要连接哪些 MCP 服务端（参见[快速设置](#quick-setup)）。当用户或管理员在运行时配置该服务端列表时（例如在聊天应用或演练场中），这些内置函数最为有用。如果你的应用只连接一两个由你控制的 MCP 服务端，那么在你自己的组件目录中编写自定义函数通常更简单（参见[高级配置和故障排除](#advanced-configuration-and-troubleshooting)下的*添加你自己的数据解析函数*）。

以下是 `@a2ui/catalog-mcp` 中的四个数据函数：

| 函数          | 参数            | 作用                                                                                                                         |
| :---------------- | :------------------- | :----------------------------------------------------------------------------------------------------------------------------------- |
| `transformData`   | `jmespath`, `data`   | 对 `data` 求值标准 [JMESPath](https://jmespath.org/specification.html) 查询（缺失字段返回 `null`）。 |
| `updateDataModel` | `updates`            | 将 `updates` 中的每个 `{path: value}` 键值对写入界面面数据模型（`/` 键为绝对路径；其他键相对于上下文解析）。 |
| `split`           | `value`, `separator` | 按 `separator` 拆分字符串（或字符串数组中的每一项），当 `separator` 为 `""` 时拆分为单个字符。        |
| `regexCapture`    | `value`, `pattern`   | 返回字符串（或数组中的每个字符串）中 `pattern` 首次匹配的捕获组（若不匹配则返回 `null`）。           |

<details>
<summary>示例：解析纯文本搜索结果</summary>

在 [`mcp-text-tool-result.json`](https://github.com/a2ui-project/a2ui/blob/main/catalogs/mcp/v1/examples/mcp-text-tool-result.json) 中，搜索工具返回以空行（`\n\n`）分隔的文本记录，每条记录以 `Title: ...` 和 `URL: ...` 开头。此链将文本拆分为记录，从每条记录中捕获标题和 URL，丢弃不匹配的头部块（`[?@ != null]`），并将结果数组写入 `/results`：



```json
{
  "@call": "updateDataModel",
  "catalogId": "https://a2ui.org/specification/v1_0/catalogs/mcp/catalog.json",
  "args": {
    "updates": {
      "@call": "transformData",
      "catalogId": "https://a2ui.org/specification/v1_0/catalogs/mcp/catalog.json",
      "args": {
        "jmespath": "{\"/results\": [?@ != null].{title: [0], url: [1]}}",
        "data": {
          "@call": "regexCapture",
          "catalogId": "https://a2ui.org/specification/v1_0/catalogs/mcp/catalog.json",
          "args": {
            "pattern": "^Title: (.*)\nURL: (.*)",
            "value": {
              "@call": "split",
              "catalogId": "https://a2ui.org/specification/v1_0/catalogs/mcp/catalog.json",
              "args": {
                "separator": "\n\n",
                "value": {
                  "@call": "transformData",
                  "catalogId": "https://a2ui.org/specification/v1_0/catalogs/mcp/catalog.json",
                  "args": {
                    "jmespath": "text",
                    "data": {
                      "@call": "callMcpTool",
                      "catalogId": "https://a2ui.org/specification/v1_0/catalogs/mcp/catalog.json",
                      "args": {
                        "name": "tavily-search",
                        "arguments": {"query": {"@path": "/query"}}
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  }
}
```



</details>

### 返回 A2UI 界面面的工具

专为 A2UI 构建的 MCP 服务端可以将 `application/a2ui+json` UI 资源附加到其工具或工具响应中。当 `callMcpTool` 运行这些工具之一时，它会获取 UI 资源，并将 A2UI 消息转发给你传递给 `configureMcpCatalog` 的 `processor`。要构建提供 A2UI 布局的 MCP 服务端，请参见[从 MCP 服务端提供 A2UI 布局](/guides/a2ui-over-mcp/)。

---

## 高级配置和故障排除

展开以下任意部分，了解多服务端路由、部分组件目录注册、自定义解析器、正则表达式规则以及故障排除修复方法：

<details>
<summary>跨多个 MCP 服务端路由工具调用（<code>configureMcpCatalog</code> 选项）</summary>

A2UI 载荷仅按名称引用工具，从不硬编码服务端 URL。如果你的宿主连接多个 MCP 服务端，请在启动时使用 `listTools()` 发现每个服务端的工具，并在 `getMcpClientForTool` 中将每个 `toolName` 路由到匹配的客户端（它也可能返回一个 `Promise`）：



```ts
configureMcpCatalog({
  getMcpClientForTool: toolName => clientsByTool.get(toolName) ?? defaultClient,
  processor,
});
```



你可以随时再次调用 `configureMcpCatalog` 来更新各个选项：

| 选项                | 类型                                                             | 用途                                                                                                                              |
| :-------------------- | :--------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------- |
| `getMcpClientForTool` | `(toolName: string) => McpToolClient \| Promise<...>`            | 返回处理 `toolName` 的 MCP 客户端（`Pick<Client, 'request' \| 'readResource' \| 'listTools'>`）。                         |
| `processor`           | `MessageProcessor`                                               | 接收从工具结果和 `application/a2ui+json` UI 资源中提取的 A2UI 消息。                                         |
| `defaultVersion`      | `string`                                                         | 标记到省略了 `version` 的解码工具结果消息上的协议版本（默认为 `'1.0'`）。                                |
| `onMcpAppResource`    | `(payload: McpAppResourcePayload, context: DataContext) => void` | 当 `callMcpTool` 解析 `ui://`（`text/html;profile=mcp-app`）资源时调用的可选回调。                              || `sandbox`             | `Partial<SandboxConfig>`                                         | 覆盖 `/a2ui-sandbox/` 的托管位置（`baseUrl`，默认 `'/a2ui-sandbox/'`）或其启动检查（`disableSecuritySelfTest`）。 |

如果你在自定义路径或专用沙箱源上提供沙箱目录，请在渲染第一个界面面之前设置 `sandbox.baseUrl`：



```ts
configureMcpCatalog({sandbox: {baseUrl: '/static/frames/'}});
```



如果未配置 `getMcpClientForTool`，`McpApp` 会将来自嵌入式小组件的允许工具调用作为以该工具命名的 A2UI 操作进行分发，因此后端代理智能体可以通过 `MessageProcessor` 操作回调来处理它们。

</details>

<details>
<summary>仅注册部分组件目录</summary>

如果你想公开 `McpApp` 和 `callMcpTool` 而不包含四个数据函数（或挑选特定函数），请使用 `mcpCatalog.withEntries` 和各个 `*Implementation` 导出（`CallMcpToolImplementation`、`TransformDataImplementation`、`UpdateDataModelImplementation`、`SplitImplementation` 和 `RegexCaptureImplementation`）派生一个受限的组件目录：



```ts
import {CallMcpToolImplementation, mcpCatalog} from '@a2ui/catalog-mcp';

const mcpAppOnlyCatalog = mcpCatalog.withEntries(
  [...mcpCatalog.components.values()],
  [CallMcpToolImplementation],
);
```



</details>

<details>
<summary>添加你自己的数据解析函数</summary>

`@a2ui/catalog-mcp` 中的每个函数都必须在每个 A2UI 渲染器中实现，因此内置函数列表保持精简。如果你需要诸如 CSV 之类的专用解析器，请在[你自己的组件目录](/guides/defining-a-catalog/)中使用 `createFunctionImplementation` 定义它，并将该组件目录与 `mcpCatalog` 一起注册：



```ts
import {z} from 'zod';

import {mcpCatalog} from '@a2ui/catalog-mcp';
import {
  basicCatalog,
  Catalog,
  createFunctionImplementation,
  DynamicStringSchema,
  MessageProcessor,
} from '@a2ui/web_core/v1_0';

const ParseCsvImplementation = createFunctionImplementation(
  {
    name: 'parseCsv',
    returnType: 'any',
    schema: z.object({value: DynamicStringSchema}),
    description: 'Splits CSV text into rows of cells.',
  },
  ({value}) =>
    String(value)
      .split('\n')
      .map(line => line.split(',')),
);

const parsersCatalog = new Catalog(
  'https://example.com/catalogs/parsers.json',
  '1.0',
  [],
  [ParseCsvImplementation],
);

const processor = new MessageProcessor([basicCatalog, mcpCatalog, parsersCatalog], onAction);
```



随后，载荷可以使用 `"catalogId": "https://example.com/catalogs/parsers.json"` 调用 `parseCsv`，并将其与 `callMcpTool` 和 `transformData` 组合使用。

</details>

<details>
<summary><code>regexCapture</code> 中的正则表达式规则</summary>

为使载荷可在 Web 和原生渲染器之间移植，`regexCapture` 接受 JavaScript 正则表达式语法，但不支持前瞻或后顾断言（`(?=`、`(?!`、`(?<=`、`(?<!`），也不支持反向引用（`\1` 到 `\9`、`\k<name>`）。它还会拒绝易受灾难性回溯影响的模式，使用与基础组件目录的 `regex` 函数相同的安全检查。不支持或不安全的模式会抛出 `A2uiExpressionError`。

</details>

<details>
<summary>排查重复的 Lit 或 <code>@a2ui/web_core</code> 包</summary>

加载两份 `lit` 或 `@a2ui/web_core` 会破坏自定义元素注册和 `Catalog` 实例检查。请运行 `npm dedupe`（并检查 `npm ls lit @a2ui/web_core`），并在 Vite 中将 `resolve: {dedupe: ['lit', '@a2ui/web_core']}` 添加到 `vite.config.ts`。

</details>

---

## 后续步骤

1. 配置 `/a2ui-sandbox/`，运行看板展示，并在[在 A2UI 界面面中嵌入 MCP 应用](/guides/mcp-apps-in-a2ui/)中探索双 iframe 隔离。
2. 在[从 MCP 服务端提供 A2UI 布局](/guides/a2ui-over-mcp/)中构建一个返回可复用 A2UI 布局模板的 MCP 服务端。
3. 在[在 MCP 应用中渲染 A2UI](/guides/a2ui-in-mcp-apps/)中，将 A2UI 渲染器打包进一个独立的 `ui://` 小组件，以供外部 MCP 宿主使用。
4. 浏览 [`@a2ui/catalog-mcp` README](https://github.com/a2ui-project/a2ui/blob/main/typescript/catalogs/mcp/README.md) 中的 TypeScript API 参考以及 [MCP 组件目录 JSON 模式](#mcp_catalog.json)。

---

## 组件目录模式

### mcp_catalog.json

- 原始 JSON 模式：[mcp_catalog.json](https://a2ui.org/specification/v1_0/json/mcp_catalog.json)