# SDK

> 官方 A2UI Core、Agent 和 Renderer SDK，涵盖 TypeScript、Python、Dart、Swift 和 Kotlin。

规范 URL：https://a2ui.org/concepts/sdks/

官方 A2UI SDK 分为三层：

- **Core SDK**：用于共享协议模型和界面面状态。
- **Agent SDK**：用于组件目录驱动的提示生成和模型输出编译。
- **Renderer SDK**：用于在客户端 UI 框架中挂载界面面状态。

Agent SDK 和 Renderer SDK 都构建在各自语言的 Core SDK 之上，因此服务端验证和客户端消息解析在每种语言中共享同一套实现。客户端-服务端应用通常会在网络边界两侧各搭配两层，例如 Python 智能体服务端与 SwiftUI 或 Jetpack Compose 客户端通信。在同一语言中同时处理模型推理和 UI 渲染的代码库（例如 TypeScript Web 应用或 Dart 和 Flutter 应用）可以在一个项目中同时使用全部三层。

## Core SDK

每个 Agent SDK 和 Renderer SDK 都依赖其语言的 Core SDK，后者实现了智能体和客户端共用的协议数据结构、响应式状态容器和表达式求值器。

### 主要功能

1. 解析和序列化受支持协议版本（TypeScript 和 Python 中为 v1.0、v0.9.1 和 v0.8）的 A2UI [wire 消息](/concepts/messages/)。
2. 加载 [Catalog](/concepts/catalogs/) JSON 模式，并验证组件层级、放置约束和消息负载。
3. 维护每个界面面的组件图和 JSON [数据模型](/concepts/data-binding/)状态，同时按组件 ID 和 JSON Pointer 路径应用增量更新。
4. 对数据绑定、集合模板、字符串插值表达式、函数调用和验证检查进行求值。

### 包

| 语言       | 已发布包                                                                                                                                             | 版本                     | 源码                                                                                              |
| :--------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------- | :--------------------------- | :-------------------------------------------------------------------------------------------------- |
| TypeScript | [@a2ui/web_core](https://www.npmjs.com/package/@a2ui/web_core)                                                                                                 | v0.8,&nbsp;v0.9.1,&nbsp;v1.0 | [typescript/core/web_core](https://github.com/a2ui-project/a2ui/tree/main/typescript/core/web_core) |
| Python     | [a2ui-core](https://pypi.org/project/a2ui-core/)                                                                                                               | v0.8,&nbsp;v0.9.1,&nbsp;v1.0 | [python/a2ui_core](https://github.com/a2ui-project/a2ui/tree/main/python/a2ui_core)                 |
| Dart       | [a2ui_core](https://pub.dev/packages/a2ui_core)                                                                                                                | v0.9.1,&nbsp;v1.0            | [dart/a2ui_core](https://github.com/a2ui-project/a2ui/tree/main/dart/a2ui_core)                     |
| Swift      | [A2UISwiftCore](https://github.com/a2ui-project/a2ui/blob/main/Package.swift)<br/>[BasicCatalog](https://github.com/a2ui-project/a2ui/blob/main/Package.swift) | v0.9.1,&nbsp;v1.0            | [swift/core](https://github.com/a2ui-project/a2ui/tree/main/swift/core)                             |
| Kotlin     | [androidx.a2ui](https://developer.android.com/jetpack/androidx/releases/a2ui)                                                                                  | v0.9.1                       | [AndroidX a2ui](https://cs.android.com/androidx/platform/frameworks/support/+/androidx-main:a2ui/)  |

所有 v0.9.1 包都接受 v0.9 wire 信封和组件目录 ID。Swift 包通过 Swift Package Manager 从 [`a2ui-project/a2ui`](https://github.com/a2ui-project/a2ui) 分发（`A2UISwiftCore` 产品公开 `A2UICore` 模块），Google Maven 上的 AndroidX 组发布 `a2ui-model` 和 `a2ui-engine` 构件。

大多数应用通过 [Agent SDK](#agent-sdk) 或 [Renderer SDK](#renderer-sdk) 自动安装 Core SDK，不过你也可以直接依赖 Core SDK 来构建无头状态处理器或自定义 UI 适配器。要在其他语言中实现 Core SDK，请阅读 [`blueprints/modules`](https://github.com/a2ui-project/a2ui/tree/main/blueprints/modules)，并对照 [`conformance/core`](https://github.com/a2ui-project/a2ui/tree/main/conformance/core) 中的 YAML 测试套件进行验证。

## Agent SDK

Agent SDK 将语言模型或智能体运行时连接到 A2UI 协议，同时将模型选择、工具执行和对话状态交由你的应用控制。

### 主要功能

1. 根据客户端渲染器报告的能力，协商活动 [Catalog](/concepts/catalogs/) 定义和协议版本（v0.9.1 和 v1.0）（参见 [Overview](/concepts/overview/)）。
2. 直接根据组件目录模式和提示指令生成技能、系统提示指令和示例，取代在组件变更时就会过时的手写提示。
3. 将来自[推理格式](/concepts/inference-formats/)的流式或批量模型输出（例如可减少输出 token 且无需更改客户端的紧凑 Express 语法，或分块修复的 Direct JSON）编译为标准 A2UI [wire 消息](/concepts/messages/)。
4. 在服务端根据活动界面面状态对传出消息进行有状态验证，以便在传输前将损坏的组件 ID、放置违规或模式不匹配反馈给模型进行自我纠正。
5. 支持 Python 中可选的服务器端 [`@macro`](/guides/macros/) 展开，并与包括 [Google ADK](https://github.com/google/adk-python) 和 [A2A 协议](https://a2a-protocol.org/) 在内的智能体框架和传输方式集成。

### 包

| 语言       | 已发布包                                                                                                                                                           | 版本                     | 源码                                                                                                                                                                                                                                                            |
| :--------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :--------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- || TypeScript | [@a2ui/agent](https://www.npmjs.com/package/@a2ui/agent)                                                                                                                     | v0.9.1,&nbsp;v1.0            | [typescript/agents/a2ui_agent](https://github.com/a2ui-project/a2ui/tree/main/typescript/agents/a2ui_agent)                                                                                                                                                       |
| Python     | [a2ui-agent-sdk](https://pypi.org/project/a2ui-agent-sdk/)<br/>[a2ui-adk](https://pypi.org/project/a2ui-adk/) (ADK)<br/>[a2ui-a2a](https://pypi.org/project/a2ui-a2a/) (A2A) | v0.8,&nbsp;v0.9.1,&nbsp;v1.0 | [python/a2ui_agent](https://github.com/a2ui-project/a2ui/tree/main/python/a2ui_agent)<br/>[python/a2ui_adk](https://github.com/a2ui-project/a2ui/tree/main/python/a2ui_adk)<br/>[python/a2ui_a2a](https://github.com/a2ui-project/a2ui/tree/main/python/a2ui_a2a) |
| Dart       | [a2ui_agent](https://pub.dev/packages/a2ui_agent)                                                                                                                            | v0.9.1,&nbsp;v1.0            | [dart/a2ui_agent](https://github.com/a2ui-project/a2ui/tree/main/dart/a2ui_agent)                                                                                                                                                                                 |

Swift 和 Kotlin 面向客户端渲染，而非服务端智能体生成。

### Go 和社区 SDK

对于 **Go** 服务和 CLI 客户端，社区维护的库涵盖服务端验证、流式解析器和终端渲染——包括 [`satorunooshie/a2ui-go`](https://github.com/satorunooshie/a2ui-go)、[`tmc/a2ui`](https://pkg.go.dev/github.com/tmc/a2ui)、[`charmbracelet/a2tea`](https://github.com/charmbracelet/a2tea) 和 [`muncus/a2term`](https://github.com/muncus/a2term)（版本详情列于[社区项目](/ecosystem/renderers/)）。

要在 Go、Rust、C# 或其他语言中实现经一致性验证的 Core 或 Agent SDK，请遵循 [`blueprints/modules`](https://github.com/a2ui-project/a2ui/tree/main/blueprints/modules) 中与语言无关的规范，对照 [`conformance/core`](https://github.com/a2ui-project/a2ui/tree/main/conformance/core) 和 [`conformance/agent`](https://github.com/a2ui-project/a2ui/tree/main/conformance/agent) 中的 YAML 测试套件验证行为一致性，并提交拉取请求将你的包添加到[社区项目](/ecosystem/renderers/#how-to-submit-a-project)。

有关配置 `A2uiGenerator`、协商能力和编译模型响应的 TypeScript、Python 和 Dart 示例，请参阅[在智能体中使用组件目录](/concepts/catalogs/#using-a-catalog-in-an-agent)和[推理格式](/concepts/inference-formats/#how-inference-formats-stay-swappable)，或在[快速入门](/quickstart/)中运行一个可用的智能体。

## 渲染器 SDK

渲染器 SDK 将 Core SDK 解析后的界面面状态连接到客户端 UI 框架。官方渲染器 SDK 包含[基础组件目录](/concepts/catalogs/#the-basic-catalog)的内置实现，并通过宿主框架的主题系统进行样式设置，还允许你注册自定义组件目录，为其提供逐组件的渲染逻辑和本地函数（参见[如何定义组件目录](/guides/defining-a-catalog/)）。

### 主要功能

1. 在支持的协议版本（v0.9.1、v1.0，以及 Web 上的 v0.8）之间应用增量[界面面、组件和数据模型更新](/concepts/messages/)，仅更新发生变化的子树，使未变化的同级节点保持焦点和本地 UI 状态。
2. 求值[响应式数据绑定](/concepts/data-binding/)、嵌套集合作用域、相对 JSON 指针和本地双向输入编辑。
3. 执行[本地组件目录函数](/concepts/catalogs/#functions)和[响应式验证检查](/specification/v1.0-a2ui/#component-validation--check-rules)，强制执行 v1.0 调用方和用户激活规则。
4. 为你的传输层构建能力和数据模型同步元数据载荷，派发用户操作事件和结构化错误消息，并处理 v1.0 双向函数 RPC。
5. 将协议无障碍属性映射到 Flutter、Web WAI-ARIA、SwiftUI 和 Jetpack Compose 的宿主无障碍 API。

### 包

| 框架       | 已发布的包                                                                                                                                                                            | 版本                     | 源码                                                                                                                                                                                                                                                                                                  |
| :-------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :--------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Flutter         | [a2ui_flutter](https://pub.dev/packages/a2ui_flutter)                                                                                                                                         | v0.9.1,&nbsp;v1.0            | [dart/a2ui_flutter](https://github.com/a2ui-project/a2ui/tree/main/dart/a2ui_flutter)                                                                                                                                                                                                                   |
| React           | [@a2ui/react](https://www.npmjs.com/package/@a2ui/react)                                                                                                                                      | v0.8,&nbsp;v0.9.1,&nbsp;v1.0 | [typescript/renderers/react](https://github.com/a2ui-project/a2ui/tree/main/typescript/renderers/react)                                                                                                                                                                                                 |
| Lit             | [@a2ui/lit](https://www.npmjs.com/package/@a2ui/lit)                                                                                                                                          | v0.8,&nbsp;v0.9.1,&nbsp;v1.0 | [typescript/renderers/lit](https://github.com/a2ui-project/a2ui/tree/main/typescript/renderers/lit)                                                                                                                                                                                                     || Angular         | [@a2ui/angular](https://www.npmjs.com/package/@a2ui/angular)                                                                                                                                  | v0.8,&nbsp;v0.9.1,&nbsp;v1.0 | [typescript/renderers/angular](https://github.com/a2ui-project/a2ui/tree/main/typescript/renderers/angular)                                                                                                                                                                                             |
| SwiftUI         | [A2UISwiftUI](https://github.com/a2ui-project/a2ui/blob/main/Package.swift)<br/>[BasicCatalogSwiftUI](https://github.com/a2ui-project/a2ui/blob/main/Package.swift)                           | v0.9.1,&nbsp;v1.0            | [swift/swiftui](https://github.com/a2ui-project/a2ui/tree/main/swift/swiftui)                                                                                                                                                                                                                           |
| Jetpack Compose | [androidx.a2ui.compose](https://developer.android.com/jetpack/androidx/releases/a2ui-compose)<br/>[material3-a2ui](https://developer.android.com/jetpack/androidx/releases/compose-material3) | v0.9.1                       | [AndroidX a2ui](https://cs.android.com/androidx/platform/frameworks/support/+/androidx-main:a2ui/) · [material3-a2ui](https://cs.android.com/androidx/platform/frameworks/support/+/androidx-main:compose/material3/material3-a2ui/) · [文档](https://developer.android.com/develop/ui/compose/agentic) |

在 Web 上，[`@a2ui/web_core`](https://www.npmjs.com/package/@a2ui/web_core) 提供 React、Lit 和 Angular 共用的基础组件目录实现，[`@a2ui/markdown-it`](https://www.npmjs.com/package/@a2ui/markdown-it)（[源码](https://github.com/a2ui-project/a2ui/tree/main/typescript/renderers/markdown-it)）在文本组件内渲染 Markdown，而 [`@a2ui/catalog-mcp`](https://www.npmjs.com/package/@a2ui/catalog-mcp) 添加 MCP 应用组件（参见[从 A2UI 调用 MCP 工具](/guides/mcp-catalog/)）。

有关在 Flutter、Web、SwiftUI 和 Jetpack Compose 中设置消息处理器、注册组件控件和本地函数以及挂载界面面的示例，请参见[在渲染器中注册组件目录](/concepts/catalogs/#registering-a-catalog-in-a-renderer)和[如何定义组件目录](/guides/defining-a-catalog/)，或在[快速入门](/quickstart/)中运行 React 或 Flutter 客户端。阅读[编写通用 Web 组件](/guides/authoring-universal-components/)以在 React、Lit 和 Angular 之间共享自定义组件，或查看 [Android Jetpack Compose 指南](https://developer.android.com/develop/ui/compose/agentic)了解 Android 集成。浏览[社区项目](/ecosystem/renderers/)了解社区渲染器，或查阅 [`blueprints/modules`](https://github.com/a2ui-project/a2ui/tree/main/blueprints/modules) 和 [`conformance`](https://github.com/a2ui-project/a2ui/tree/main/conformance) 以构建自定义框架适配器。