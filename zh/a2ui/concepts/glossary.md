# 术语表

> A2UI 协议、SDK 和生成式 UI 术语的按字母顺序参考。

规范 URL：https://a2ui.org/concepts/glossary/

A2UI（Agent to User Interface，智能体到用户界面）为其线上协议、客户端和服务端 SDK 以及生成式 UI 模式使用特定术语，以下按字母顺序定义。

[A](#a) · [B](#b) · [C](#c) · [D](#d) · [E](#e) · [F](#f) · [G](#g) · [I](#i) · [M](#m) · [N](#n) · [P](#p) · [R](#r) · [S](#s)

<span id="a2ui-protocol-terms"></span>
<span id="a2ui-agent-terms"></span>
<span id="generative-ui-terms"></span>

## A

### A2UI

**Agent to User Interface（智能体到用户界面）**，一个开源的生成式 UI 框架（一个平台无关的流式协议、原生渲染器和智能体 SDK），让[智能体](#agent)能够在 Web、移动端和桌面端[渲染器](#renderer)上生成有状态的原生用户界面，而无需通过线上传输可执行代码、HTML 或 CSS。

参见[概述：A2UI 的工作原理](/concepts/overview/)和 [v1.0 协议规范](/specification/v1.0-a2ui/)。

### A2UI 消息

在[智能体](#agent)和[渲染器](#renderer)之间通过流式或请求-响应传输交换的单个 JSON 信封。

消息沿两个方向流动：[`agent_to_renderer`](#agent_to_renderer) 信封创建或删除[界面面](#surface)、更新[组件](#component)和[数据模型](#data-model)、调用渲染器函数并返回智能体函数结果；[`renderer_to_agent`](#renderer_to_agent) 信封派发用户[事件](#event)、调用智能体函数、返回渲染器函数结果并报告验证或运行时错误。由于 A2UI 支持通过流式传输进行渐进式交付，消息流可能处于进行中、已完成，或在传输提前停止时被中断。

参见[消息](/concepts/messages/)。

### A2UI 标签

模型到智能体文本输出中的分隔标签，例如 `<a2ui>...</a2ui>`（由 Express [推理格式](#inference-format)使用）或 `<a2ui-json>...</a2ui-json>`（由 Direct JSON 格式使用），用于标记结构化 UI 块的开始和结束。

由于单个模型响应可以将对话性散文与一个或多个 UI 块交错，[智能体 SDK](#agent-sdk) 解析器会扫描 A2UI 标签，以在将这些块编译为 [`agent_to_renderer`](#agent_to_renderer) 消息之前，将散文与原始 UI 块分离。

参见[推理格式](/concepts/inference-formats/)。

### A2uiGenerator

[智能体 SDK](#agent-sdk) 中的顶层协调器类，持有智能体支持的 `CatalogConfig` 条目、可选的提示示例以及默认的[推理格式](#inference-format)工厂（默认为 `ExpressFormatFactory`）。

对于每个会话或请求，使用渲染器的[能力](#capabilities)调用 `createProcessor`（在 TypeScript 和 Dart 中）或 `create_processor`（在 Python 中）会协商活动的[组件目录](#catalog)，并返回一个 `A2uiRequestProcessor`，该对象生成系统提示指令，并依据 `RendererState` 解析和验证模型响应。

参见[智能体 SDK](/concepts/sdks/#agent-sdk)和[如何将 A2UI 集成到智能体中](/guides/agent-integration/)。

### 操作

UI [组件](#component)（例如 `Button.action`）上的交互处理程序属性，在 v1.0 中由 [`common_types.json#/$defs/Action`](/specification/v1.0/schemas/#common_types.json/$defs/Action) 定义，在 v0.9.1 中由 [`common_types.json#/$defs/Action`](/specification/v0.9.1/schemas/#common_types.json/$defs/Action) 定义。

`Action` 是一个 `oneOf` 联合类型，指定用户与组件交互时的两种行为之一：

1. [`event`](#event)（`{"event": {"name": "...", "context": {...}}}`），使渲染器解析任何绑定的值，并在 [`renderer_to_agent`](#renderer_to_agent) 中发送出站 [`action`](/specification/v1.0/schemas/#renderer_to_agent.json/properties/action) 消息，以通知智能体用户意图。
2. [`functionCall`](#function-call)（v1.0 中为 `{"functionCall": {"@call": "...", "args": {...}}}`，v0.9.1 中为 `"call"`），调用[函数](#function)而不派发 `action` 事件消息（在 v1.0 中，在渲染器本地运行，或在本地未实现时通过 [`callAgentFunction`](#callagentfunction) 路由到智能体）。

参见[操作与函数](/concepts/actions-and-functions/)以及协议规范中的[定义操作](/specification/v1.0-a2ui/#defining-actions)。

### 智能体

<span id="a2ui-agent-and-a2ui-renderer"></span>
<span id="agent-architecture"></span>

发出 [`agent_to_renderer`](#agent_to_renderer) 消息以在[渲染器](#renderer)上构建和更新 UI [界面面](#surface)，并处理入站 [`renderer_to_agent`](#renderer_to_agent) 事件和远程函数调用的应用程序或服务。

为了决定发出什么 UI 和数据，智能体通常调用大型语言模型（LLM）、在编排器背后协调专门的子智能体，或运行确定性的应用程序逻辑（例如，在受监管的工作流或自动化测试中）。智能体可以在服务端通过 AG-UI、Agent-to-Agent（A2A）、Model Context Protocol（MCP）、Server-Sent Events（SSE）或 WebSockets 等传输运行，也可以在与渲染器相同的客户端进程中运行。智能体可以是有状态的（跨轮次保留协商的[组件目录](#catalog)和 `RendererState`），也可以是无状态的（在每个请求中接收渲染器[能力](#capabilities)和界面面[数据模型](#data-model)元数据）。

参见[概述：A2UI 的工作原理](/concepts/overview/)和[如何将 A2UI 集成到智能体中](/guides/agent-integration/)。

### 智能体 SDK

一方提供的智能体侧库（在每种语言的 [Core SDK](#core-sdk) 之上为 TypeScript、Python 和 Dart 发布），管理[智能体](#agent)与语言模型和[渲染器](#renderer)的交互。

智能体 SDK 通过[组件目录转换器](#catalog-transformer)加载和裁剪[组件目录](#catalog)，通过 [`A2uiGenerator`](#a2uigenerator) 协商渲染器[能力](#capabilities)，生成模型技能和系统提示片段，将[推理格式](#inference-format)输出编译为线上 JSON，并依据 `RendererState` 验证负载，以便将错误反馈给模型进行自我纠正。

参见[智能体 SDK](/concepts/sdks/#agent-sdk)了解官方包名称和能力。### agent_to_renderer

v1.0 协议[信封模式](#envelope-schema)（[`agent_to_renderer.json`](/specification/v1.0/schemas/#agent_to_renderer.json)），用于从[智能体](#agent)流式传输或返回到[渲染器](#renderer)的消息。在 v0.9.1 中，此信封模式名为 [`server_to_client.json`](/specification/v0.9.1/schemas/#server_to_client.json)。

每条 v1.0 `agent_to_renderer` 消息都会设置 `"version": "1.0"`（v0.9.1 使用 `"version": "v0.9"` 或 `"v0.9.1"`），并搭配六个消息键之一：

1. [`createSurface`](/specification/v1.0/schemas/#agent_to_renderer.json/$defs/CreateSurfaceMessage) 初始化一个新的[界面面](#surface)（在 v1.0 中可内联嵌入初始的 `components` 和 `dataModel`）。
2. [`updateComponents`](/specification/v1.0/schemas/#agent_to_renderer.json/$defs/UpdateComponentsMessage) 在界面面的扁平组件列表中添加或替换[组件](#component)定义。
3. [`updateDataModel`](/specification/v1.0/schemas/#agent_to_renderer.json/$defs/UpdateDataModelMessage) 在界面面的[数据模型](#data-model)中某个 JSON Pointer 路径处插入、替换或删除数据（v1.0 中为 `"value": null`；v0.9.1 中省略 `value`）。
4. [`deleteSurface`](/specification/v1.0/schemas/#agent_to_renderer.json/$defs/DeleteSurfaceMessage) 移除一个界面面及其关联状态。
5. [`callRendererFunction`](#callrendererfunction)（v1.0 新增）调用一个已授权的渲染器侧[函数](#function)。
6. [`agentFunctionResponse`](/specification/v1.0/schemas/#agent_to_renderer.json/$defs/AgentFunctionResponseMessage)（v1.0 新增）为 [`callAgentFunction`](#callagentfunction) 请求返回 `value` 或 `error`。

参见协议规范中的[消息](/concepts/messages/)和[信封消息结构](/specification/v1.0-a2ui/#envelope-message-structure)。

### 智能体轮次

[智能体](#agent)在等待下一次用户输入之前，为响应用户提示或 [`Event`](#event) 而发送的一系列 [`agent_to_renderer`](#agent_to_renderer) 消息（以及任何附带的对话文本）。智能体轮次的结束由传输层发出信号，而不是由 A2UI 消息发出信号。

参见协议规范中的[消息](/concepts/messages/)和[传输解耦](/specification/v1.0-a2ui/#transport-decoupling)。

## B

### 基础组件目录

由 A2UI 项目维护的可选通用参考[组件目录](#catalog)（v1.0 中为 `https://a2ui.org/specification/v1_0/catalogs/basic/catalog.json`，[`basic_catalog.json`](/specification/v1.0-basic-catalog-implementation-guide/#basic_catalog.json)；v0.9.1 中为 `https://a2ui.org/specification/v0_9/catalogs/basic/catalog.json`，[`basic_catalog.json`](/specification/v0.9.1-basic-catalog-implementation-guide/#basic_catalog.json)）。

基础组件目录定义了 18 个标准[组件](#component)（`Row`、`Column`、`List`、`Card`、`Tabs`、`Modal`、`Divider`、`Text`、`Image`、`Icon`、`Video`、`AudioPlayer`、`Button`、`TextField`、`CheckBox`、`ChoicePicker`、`Slider` 和 `DateTimeInput`）以及 14 个[函数](#function)（`formatString`、`formatNumber`、`formatCurrency`、`formatDate`、`pluralize`、`required`、`regex`、`length`、`numeric`、`email`、`openUrl`、`and`、`or` 和 `not`）。官方[框架适配器](#framework-adapter)附带内置实现，应用程序可以重新设置其样式、将其与自定义领域组件目录组合，或将其完全替换。

参见[组件目录](/concepts/catalogs/#the-basic-catalog)和协议规范中的[基础组件目录](/specification/v1.0-a2ui/#basic-component-catalog)。

## C

### @call

v1.0 协议中保留的指令键，位于 [`FunctionCall`](/specification/v1.0/schemas/#common_types.json/$defs/FunctionCall) 对象中，用于指定要调用的组件目录或系统[函数](#function)，例如 `{"@call": "formatCurrency", "args": {"value": {"@path": "/price"}, "currency": "USD"}}`。

在 v0.9.1 中，`FunctionCall` 使用不带 `@` 前缀的 `"call"`（[`common_types.json#/$defs/FunctionCall`](/specification/v0.9.1/schemas/#common_types.json/$defs/FunctionCall)）。在 v1.0 中保留 `@` 前缀，可避免带有 `"call"` 属性的普通 JSON 对象被当作函数调用；`DynamicValue` 对象内以 `@` 开头的字面键通过将前缀加倍来转义（`"@@call"`）。

参见[函数调用](#function-call)、[操作与函数](/concepts/actions-and-functions/)以及协议规范中的[函数](/specification/v1.0-a2ui/#functions)。

### callAgentFunction

<span id="agentfunctionresponse"></span>

由[渲染器](#renderer)发送的 v1.0 [`renderer_to_agent`](#renderer_to_agent) 消息（[`renderer_to_agent.json#/properties/callAgentFunction`](/specification/v1.0/schemas/#renderer_to_agent.json/properties/callAgentFunction)），用于远程执行智能体侧[函数](#function)，例如检查实时库存或验证标识符。

当渲染器解析 [`FunctionCall`](#function-call) 的[组件目录](#catalog)并发现没有本地实现时（前提是该函数不是以 `@` 为前缀的系统函数、未声明为 `allowedCallers: "agentOnly"`，且通过任何 `requiresUserActivation` 和已声明的参数模式检查），它会发送 `callAgentFunction`，其中包含 `surfaceId`、唯一的 `functionCallId` 以及 `callFunction`（`@call`、解析后的 `catalogId` 和求值后的 `args`）。[智能体](#agent)运行该函数，并回复一个携带相同 `functionCallId` 以及 `value` 或 `error` 的 [`agentFunctionResponse`](/specification/v1.0/schemas/#agent_to_renderer.json/$defs/AgentFunctionResponseMessage)。v0.9.1 中不存在此消息，其中函数仅在渲染器上运行。

参见[操作与函数](/concepts/actions-and-functions/)以及协议规范中的 [`callAgentFunction`](/specification/v1.0-a2ui/#callagentfunction)。### callRendererFunction

<span id="rendererfunctionresponse"></span>

由[智能体](#agent)发送的 v1.0 [`agent_to_renderer`](#agent_to_renderer) 消息（[`agent_to_renderer.json#/$defs/CallRendererFunctionMessage`](/specification/v1.0/schemas/#agent_to_renderer.json/$defs/CallRendererFunctionMessage)），用于执行注册在[渲染器](#renderer)上的[函数](#function)，例如读取客户端状态或触发已授权的客户端操作。

该消息携带唯一的 `functionCallId`、可选的 `surfaceId`（其[数据模型](#data-model)提供求值上下文，省略时默认为隔离的空根模型 `{}`），以及包含 `@call`、必需的 `catalogId` 和可选的 `args` 的 `callFunction`。只有将 `allowedCallers` 设置为 `"agentOnly"` 或 `"rendererOrAgent"`（且不要求用户激活）的函数才可由智能体调用。在执行或拒绝格式正确的调用后，渲染器返回一个 [`rendererFunctionResponse`](/specification/v1.0/schemas/#renderer_to_agent.json/properties/rendererFunctionResponse)，其中包含匹配的 `functionCallId` 以及 `value` 或 `error`（格式错误的消息封装会报告一个顶层 [`error`](/specification/v1.0/schemas/#renderer_to_agent.json/properties/error) 消息，携带 `functionCallId`）。v0.9.1 中不存在。

参见[操作与函数](/concepts/actions-and-functions/)以及协议规范中的 [`callRendererFunction`](/specification/v1.0-a2ui/#callrendererfunction)。

### Capabilities

<span id="capabilities-object"></span>

通过传输握手或逐消息传输元数据（而非作为 [A2UI 消息](#a2ui-message)）交换的元数据载荷，用于声明各方支持哪些[组件目录](#catalog)：

1. 渲染器能力（[`renderer_capabilities.json`](/specification/v1.0/schemas/#renderer_capabilities.json)，在 v1.0 中发送于 `a2uiRendererCapabilities` 元数据键下；在 v0.9.1 中为 `client_capabilities.json`](/specification/v0.9.1/schemas/#client_capabilities.json)，位于 `a2uiClientCapabilities` 下）在协议版本键（v1.0 中为 `"1.0"`，v0.9.1 中为 `"v0.9.1"`，v0.9 中为 `"v0.9"`）下声明 `supportedCatalogIds` 和可选的 `inlineCatalogs`。
2. 智能体能力（v1.0 中为 [`agent_capabilities.json`](/specification/v1.0/schemas/#agent_capabilities.json)；v0.9.1 中为 [`server_capabilities.json`](/specification/v0.9.1/schemas/#server_capabilities.json)）声明智能体的 `supportedCatalogIds` 和 `acceptsInlineCatalogs` 标志。

参见[概述：A2UI 如何工作](/concepts/overview/)以及协议规范中的[能力与元数据](/specification/v1.0-a2ui/#capabilities-and-metadata)。

### Catalog

一份带版本的 JSON Schema 文档（[`catalog_definition.json`](/specification/v1.0/schemas/#catalog_definition.json)），由唯一的 `catalogId` 字符串（通常格式化为 URI）标识，定义了在[智能体](#agent)与[渲染器](#renderer)之间共享的 UI [组件](#component)、[函数](#function)和 Markdown `instructions`。

组件目录是一份显式允许列表：智能体使用它来构建模型提示并验证生成的消息，而渲染器将每个声明的组件绑定到原生 UI 控件，并将每个本地函数绑定到客户端代码。组件目录可以定义底层原语（例如[基础组件目录](#basic-catalog)中的 `Row`、`Text` 和 `Button`）或领域特定组件（例如 `FlightSelector` 或 `HotelCheckout`）。在 v1.0 中，单个[界面面](#surface)可以通过在各个条目上设置 `catalogId` 来混合使用来自多个组件目录的组件和函数。

参见[组件目录](/concepts/catalogs/)、[如何定义组件目录](/guides/defining-a-catalog/)以及协议规范中的[组件目录](/specification/v1.0-a2ui/#the-component-catalog)。

### Catalog transformer

<span id="why-catalog-transformers-are-needed"></span>
<span id="example-catalog-transformers"></span>

一种[智能体 SDK](#agent-sdk) 接口（`CatalogTransformer`），在生成提示指令和编译验证模式之前对[组件目录](#catalog)进行过滤或适配。

裁剪未使用的组件和函数可降低提示词元消耗，并限制模型针对特定任务或用户角色可输出的 UI 能力。TypeScript、Python 和 Dart 智能体 SDK 中的内置实现包括 `ComponentPruningTransformer`（保留组件名称的允许列表）和 `FunctionPruningTransformer`（保留函数名称的允许列表）。关于服务端复合组件展开，参见 [`MacroExpander`](#macroexpander)。

参见[智能体 SDK](/concepts/sdks/#agent-sdk)。

### CheckRule

<span id="validationresult"></span>

附加到包含 [`Checkable`](/specification/v1.0/schemas/#common_types.json/$defs/Checkable)（v1.0 中为 `@checks`，v0.9.1 中为 `checks`）的输入和交互式[组件](#component)上的客户端验证规则（v1.0 中为 [`common_types.json#/$defs/CheckRule`](/specification/v1.0/schemas/#common_types.json/$defs/CheckRule)；v0.9.1 中为 [`common_types.json#/$defs/CheckRule`](/specification/v0.9.1/schemas/#common_types.json/$defs/CheckRule)）。

在 v1.0 中，每个 `CheckRule` 将一个 `condition`（一个求值为 [`ValidationResult`](/specification/v1.0/schemas/#catalog_definition.json/$defs/ValidationResult) 对象 `{valid, code, message, severity}` 或布尔值的 [`DataBinding`](#data-binding) 或 [`FunctionCall`](#function-call)）与可选的回退 `message` 配对；在 v0.9.1 中，`condition` 是一个 `DynamicBoolean`，且 `message` 为必需项。以 `"error"` 严重级别失败的检查（默认级别，也是 `false` 布尔值强制转换后的级别）会将组件标记为无效并禁用诸如 `Button` 之类的控件，而 `"warning"` 和 `"info"` 结果则显示非阻塞反馈。

参见[操作与函数](/concepts/actions-and-functions/)以及协议规范中的[组件验证与检查规则](/specification/v1.0-a2ui/#component-validation--check-rules)。

### ChildList

容器[组件](#component)（例如 `Column`、`Row` 和 `List`）用于在[界面面](#surface)的扁平组件列表中容纳多个子组件的模式类型（v1.0 中为 [`common_types.json#/$defs/ChildList`](/specification/v1.0/schemas/#common_types.json/$defs/ChildList)；v0.9.1 中为 [`common_types.json#/$defs/ChildList`](/specification/v0.9.1/schemas/#common_types.json/$defs/ChildList)）。

`ChildList` 属性接受以下两种形式之一：

1. 由 `ComponentId` 字符串组成的静态数组（例如 `["header", "body", "footer"]`）。2. 一个集合模板对象 `{"path": "/items", "componentId": "itemCard"}`，它会针对[数据模型](#data-model)中 `path` 处数组的每个元素实例化一次 `componentId`，从而为相对 [`@path`](#path) 绑定和 [`@index`](#index) 调用建立集合作用域。在 v1.0 和 v0.9.1 中，模板对象都使用普通属性名 `"path"`（而非 `"@path"`）。

请参阅协议规范中的[数据模型与数据绑定](/concepts/data-binding/#displaying-dynamic-lists-of-data)和[集合作用域（相对路径）](/specification/v1.0-a2ui/#collection-scopes-relative-paths)。

### 组件

<span id="genui-component"></span>

一种在[组件目录](#catalog)中定义的声明式 UI 元素（例如 `Card`、`Button`、`TextField` 或特定领域的 `FlightStatusCard`），由客户端[框架适配器](#framework-adapter)渲染为原生控件。

在[界面面](#surface)内，组件实例以扁平邻接表的形式在 `createSurface` 或 `updateComponents` 中发送，而不是嵌套树：每个条目都有一个唯一的 `id`（在 v1.0 中遵循 Unicode UAX #31 标识符规则）、一个 `component` 类型名、可选的 `@catalogId`、`@accessibility` 属性，以及 `@metadata.extensions`（在 v0.9.1 中为裸 `accessibility`），并通过 ID 引用子项（`ComponentId` 或 [`ChildList`](#childlist)）。每个渲染的界面面都需要一个带有 `"id": "root"` 的组件，该组件挂载在保留的不可变 `Surface` 容器内（[`common_types.json#/$defs/Surface`](/specification/v1.0/schemas/#common_types.json/$defs/Surface)）。

请参阅协议规范中的[组件目录](/concepts/catalogs/)和[组件模型](/specification/v1.0-a2ui/#component-model)。

### 核心 SDK

<span id="core-library"></span>
<span id="recommended-code-organization"></span>

每种语言中与 UI 框架无关的基础库，由 [Agent SDK](#agent-sdk) 和客户端[框架适配器](#framework-adapter)共享。

核心 SDK 实现了协议消息模型、`Catalog` 模式、响应式界面面和[数据模型](#data-model)状态容器（`SurfaceGroupModel`、`SurfaceModel`、`ComponentModel` 和 `DataModel`，在 Swift 中命名为 `SurfaceViewModel`，在 Kotlin 中为 `A2uiCoreSurfaceGroupModel`、`A2uiCoreSurfaceModel`、`A2uiCoreComponentRegistry` 和 `A2uiCoreDataModel`，在 `compose-runtime` 中为 `A2uiComponentModel`）、JSON Pointer 解析、[`@path`](#path) 和 [`@call`](#call) 表达式求值、[`MessageProcessor`](#messageprocessor) 以及载荷验证。

请参阅[核心 SDK](/concepts/sdks/#core-sdk)了解各语言的官方包名。

## D

### 数据绑定

<span id="data-reference"></span>

通过 [`DataBinding`](/specification/v1.0/schemas/#common_types.json/$defs/DataBinding) 对象（v1.0 中为 `{"@path": "..."}`，v0.9.1 中为 `{"path": "..."}`）而非字面值，将[组件](#component)的动态属性（[`common_types.json`](/specification/v1.0/schemas/#common_types.json) 中的 `DynamicString`、`DynamicNumber`、`DynamicBoolean`、`DynamicStringList` 或 `DynamicValue`）连接到界面面[数据模型](#data-model)中的路径。

显示组件（例如 `Text`）使用单向响应式绑定，每当绑定路径发生变化时就会更新。输入组件（例如 `TextField`、`CheckBox` 和 `Slider`）建立本地双向绑定，读取绑定路径处的当前值，并将用户编辑立即写回本地数据模型，而不会产生每次按键的网络流量。

请参阅 [`@path`](#path)、[数据模型与数据绑定](/concepts/data-binding/)以及协议规范中的[数据模型表示：绑定、作用域](/specification/v1.0-a2ui/#data-model-representation-binding-scope)。

### 数据模型

在[渲染器](#renderer)上为每个[界面面](#surface)维护的隔离、响应式 JSON 状态对象，并与拥有该界面面的[智能体](#agent)共享。

智能体在 `createSurface`（v1.0）中内联填充或修改数据模型，或通过 [`updateDataModel`](/specification/v1.0/schemas/#agent_to_renderer.json/$defs/UpdateDataModelMessage) 使用 [RFC 6901 JSON Pointers](https://datatracker.ietf.org/doc/html/rfc6901) 增量修改。本地用户编辑保留在渲染器上，直到通过 [`Event`](#event) `context` 绑定、作为智能体路由函数调用的已解析参数（v1.0 中为 [`callAgentFunction`](#callagentfunction)），或当 `createSurface` 设置 `"sendDataModel": true` 时通过传输元数据（v1.0 中为与 [`renderer_data_model.json`](/specification/v1.0/schemas/#renderer_data_model.json) 匹配的 `a2uiRendererDataModel`；v0.9.1 中为与 [`client_data_model.json`](/specification/v0.9.1/schemas/#client_data_model.json) 匹配的 `a2uiClientDataModel`）选择性地发送回智能体。

请参阅[数据模型与数据绑定](/concepts/data-binding/)以及协议规范中的[数据模型更新：同步与收敛](/specification/v1.0-a2ui/#data-model-updates-synchronization-and-convergence)。

### 决策模型

一种模型，它通过一次调用回答一批类型化问题（是或否、选择一个选项、为值评分），并为每个答案返回一个概率，而不是逐词元生成文本。

实验性的 `a2ui-agent-experimental` 包使用决策模型来做出 LLM 在编写屏幕时原本会做出的布局决策。

请参阅[如何将决策模型与 A2UI 配合使用](/guides/decision-models/)。

## E

### 信封模式

<span id="message-schema"></span>

一种顶层 JSON Schema，用于定义在[智能体](#agent)和[渲染器](#renderer)之间交换的 [A2UI 消息](#a2ui-message)的外部传输结构（`"version"` 加上单个消息类型键），与哪个[组件目录](#catalog)定义 UI [组件](#component)和[函数](#function)无关：

1. [`agent_to_renderer.json`](/specification/v1.0/schemas/#agent_to_renderer.json)（[`agent_to_renderer`](#agent_to_renderer)）验证从智能体到渲染器的 v1.0 消息（`"version": "1.0"`）。
2. [`renderer_to_agent.json`](/specification/v1.0/schemas/#renderer_to_agent.json)（[`renderer_to_agent`](#renderer_to_agent)）验证从渲染器到智能体的 v1.0 消息（`"version": "1.0"`）。
3. [`server_to_client.json`](/specification/v0.9.1/schemas/#server_to_client.json) 验证从服务端（智能体）到客户端（渲染器）的 v0.9.1（及 v0.8）消息，在 v1.0 中重命名为 `agent_to_renderer.json`。4. [`client_to_server.json`](/specification/v0.9.1/schemas/#client_to_server.json) 校验从客户端（渲染器）到服务端（智能体）的 v0.9.1（以及 v0.8）消息，在 v1.0 中重命名为 `renderer_to_agent.json`。

每个信封模式还配有配套的 JSON 数组（`*_list.json`）和对象包装数组（`*_list_wrapper.json`）模式，用于批量消息投递。

参见协议规范中的[消息](/concepts/messages/)和[信封消息结构](/specification/v1.0-a2ui/#envelope-message-structure)。

### 事件

组件[`Action`](#action)（在 [`common_types.json#/$defs/Action`](/specification/v1.0/schemas/#common_types.json/$defs/Action) 中为 `action.event`）的面向智能体的变体，用于向[智能体](#agent)通知用户意图，例如点击提交按钮或选择某一项。

`event` 对象声明一个必需的 `name`、一个可选的由字面值或动态绑定组成的 `context` 映射，以及（在 v1.0 中）一个可选的 `userMessage`（`DynamicString`）。当用户触发时（前提是没有组件[`CheckRule`](#checkrule)以 `"error"` 严重级别失败），[渲染器](#renderer)会针对本地[数据模型](#data-model)解析 `context` 和 `userMessage` 中的每个绑定，并在 [`renderer_to_agent`](#renderer_to_agent) 中发出一个 [`action`](/specification/v1.0/schemas/#renderer_to_agent.json/properties/action) 消息，其中包含 `name`、`surfaceId`、`sourceComponentId`、ISO 8601 格式的 `timestamp`、解析后的 `context`，以及（在 v1.0 中）可选的 `userMessage` 和 `metadata.extensions`。

参见[操作与函数](/concepts/actions-and-functions/)以及协议规范中的 [`action`](/specification/v1.0-a2ui/#action)。

## F

### 框架适配器

<span id="fw-adapter"></span>
<span id="renderer-sdk"></span>

一种特定于 UI 框架的客户端库（也称为渲染器 SDK），构建在[核心 SDK](#core-sdk) 之上，使用目标框架（如 Flutter、React、Lit Web Components、Angular、SwiftUI 或 Jetpack Compose）中的原生控件来渲染来自 [`MessageProcessor`](#messageprocessor) 的活动界面面状态。

框架适配器包含[基础组件目录](#basic-catalog)的内置实现，将 A2UI `AccessibilityAttributes`（`label`、`description`、`live`、`hidden`）映射到平台无障碍 API，并允许团队注册自定义[组件目录](#catalog)组件视图和本地[函数](#function)，同时由适配器处理响应式状态更新。

参见[渲染器 SDK](/concepts/sdks/#renderer-sdk) 了解官方包名，以及[如何将 A2UI 集成到客户端](/guides/client-integration/)。

### 函数

<span id="renderer-function"></span>
<span id="agent-function"></span>

在[组件目录](#catalog)的 `functions` 映射（[`catalog_definition.json#/$defs/FunctionDefinition`](/specification/v1.0/schemas/#catalog_definition.json/$defs/FunctionDefinition)）中声明的具名、类型化操作，带有参数模式（`args`）和 `returnType`（`"string"`、`"number"`、`"boolean"`、`"array"`、`"object"`、`"validationResult"`、`"any"` 或 `"void"`）。函数执行逻辑时无需在[智能体](#agent)和[渲染器](#renderer)之间发送原始代码。

在 v1.0 中，函数调用是在本地运行还是在智能体上运行，取决于渲染器是否注册了本地实现；而 `allowedCallers`（默认为 `"rendererOnly"`，或 `"agentOnly"`，或 `"rendererOrAgent"`）和 `requiresUserActivation` 则决定哪一侧以及哪种手势上下文可以调用它：

1. 渲染器函数在渲染器上有本地实现，执行时无需网络往返，适用于字符串和数字格式化、输入校验、布尔组合器，或诸如 `openUrl`（`requiresUserActivation: true`，需要 `"rendererOnly"`）之类的用户手势操作等任务。声明为 `allowedCallers` 设为 `"agentOnly"` 或 `"rendererOrAgent"`（且不带 `requiresUserActivation`）的函数，也可以由智能体通过 [`callRendererFunction`](#callrendererfunction) 远程调用；`"agentOnly"` 函数仍在渲染器上运行，且不能绑定到组件属性或操作。
2. 智能体函数（v1.0 新增）在渲染器上没有本地实现，在智能体上执行，用于检查库存或验证凭据等服务端任务；当渲染器解析 [`FunctionCall`](#function-call) 的组件目录并发现没有本地实现时（无论该组件目录是否声明了该函数，且前提是该调用不带 `@` 前缀、未声明为 `"agentOnly"`，也未被 `requiresUserActivation` 阻止），渲染器会派发 [`callAgentFunction`](#callagentfunction) 并等待 `agentFunctionResponse`。（在 v0.9.1 中，函数仅在渲染器上执行。）

A2UI 函数不同于语言模型工具：

| 方面 | A2UI 函数 | LLM 工具 |
| :---------- | :----------------------------------------------------------------------------------------- | :-------------------------------------------------------------------- |
| 执行者 | [渲染器](#renderer)（渲染器函数）或[智能体](#agent)（智能体函数）。 | UI 之外部的模型宿主或智能体环境。 |
| 时机 | 在 UI 渲染期间、用户交互时，或作为协议上的显式远程调用。 | 在模型生成期间，即生成响应之前或生成响应之时。 |
| 用途 | UI 格式化、输入校验、客户端副作用，或由 UI 触发的服务端查询。 | 模型推理、网络搜索、数据库查询或后端操作。 |
| 声明 | 在 A2UI [组件目录](#catalog)中声明，带有类型化的 `args`、`returnType` 和调用方规则。 | 在传递给语言模型的工具定义中声明。 |

参见[操作与函数](/concepts/actions-and-functions/)以及协议规范中的 [A2UI 内容执行中的函数](/specification/v1.0-a2ui/#functions-in-a2ui-content-execution)。

### 函数调用

对组件目录或系统[函数](#function)的调用，表示为 [`FunctionCall`](/specification/v1.0/schemas/#common_types.json/$defs/FunctionCall) 对象，在 v1.0 中带有 [`@call`](#call)（在 v0.9.1 中为 `"call"`）、可选的 `catalogId` 覆盖，以及可选的 `args`。

函数调用在协议中出现于四个位置：1. 动态组件属性绑定（`DynamicString`、`DynamicNumber`、`DynamicBoolean`、`DynamicStringList` 和 `DynamicValue`），当绑定的[数据模型](#data-model)路径发生变化时以响应式方式重新求值。
2. 校验规则（v1.0 中的 [`CheckRule`](#checkrule) `@checks[].condition`，v0.9.1 中的 `checks[].condition`），返回 `ValidationResult` 或布尔值以校验输入并控制控件是否可用。
3. 组件 [`Action`](#action) 处理函数（`action.functionCall`），由用户手势触发。
4. 显式远程过程调用信封（v1.0 中的 [`callRendererFunction`](#callrendererfunction) 和 [`callAgentFunction`](#callagentfunction)）。

参见[操作与函数](/concepts/actions-and-functions/)。

## G

### 生成式 UI 模式

<span id="known-patterns-of-genui"></span>

用于呈现智能体生成的[界面面](#surface)的常见应用布局（A2UI 协议均不强制要求）：

1. 聊天：生成的界面面按时间顺序出现在可垂直滚动的对话视图中，与文本消息并列。
2. 画布：一个共享工作区，用户和[智能体](#agent)在其中跨轮次迭代检查和更新一个或多个持久界面面。
3. 仪表板：生成的界面面按主题或角色而非时间排列，并固定停留在屏幕的固定区域。
4. 向导：生成的界面面逐步出现，为多阶段任务收集结构化输入。

参见[概述：A2UI 的工作原理](/concepts/overview/)和[如何将 A2UI 集成到客户端](/guides/client-integration/)。

## I

### @index

保留的 v1.0 通用系统[函数](#function)（[`common_types.json#/$defs/IndexSystemFunction`](/specification/v1.0/schemas/#common_types.json/$defs/IndexSystemFunction)），在渲染 [`ChildList`](#childlist) 集合模板时返回当前项从 0 开始的索引，调用形式为 `{"@call": "@index"}` 或 `{"@call": "@index", "args": {"offset": 1}}`（或在 `formatString` 内为 `${@index(offset: 1)}`）。

在嵌套集合模板中，`@index` 解析为最内层封闭模板的索引；在列表模板之外调用 `@index` 会导致求值失败（在动态绑定上报告 `EXPRESSION_ERROR`，或在 [`callRendererFunction`](#callrendererfunction) 中报告 `EXECUTION_ERROR`）。

参见[数据模型与数据绑定](/concepts/data-binding/#displaying-dynamic-lists-of-data)以及协议规范中的 [`@index` 函数](/specification/v1.0-a2ui/#the-index-function)。

### 推理格式

<span id="phases-of-parsing-of-model-to-agent-responses"></span>

语言模型在 [A2UI 标签](#a2ui-tag)内编写 UI 块时所使用的结构化记法，之后由[智能体 SDK](#agent-sdk) 将其编译为 [`agent_to_renderer`](#agent_to_renderer) 线上 JSON。

由于推理格式与线上协议解耦，智能体可以在 [`A2uiGenerator`](#a2uigenerator) 上切换格式，而无需修改客户端渲染器。支持的格式包括 Express（`ExpressFormatFactory`，默认的紧凑位置式 DSL，可减少输出 token 和解码延迟）、Direct JSON（`DirectJsonFormatFactory`，带增量流修复的原始 JSON 消息数组），以及实验性的仅限 Python 的格式（Atom 和 Elemental）。

在读取模型响应（`parseResponse` / `parse_response` 或流式 `openStream` / `open_stream`）时，智能体 SDK 解析器会运行三个阶段：

1. 标签解包（`unwrap`）：扫描模型输出中的 A2UI 开始和结束标签，将对话性文本与原始 UI 块分离。
2. 编译（`compile`）：将每个原始块从格式记法转换为 `agent_to_renderer` 消息，而不检查组件目录或 `RendererState`。
3. 校验与状态跟踪：`parseResponse` / `parse_response` 和 `openStream` / `open_stream` 根据活动[组件目录](#catalog)校验编译后的消息，并更新 `RendererState`。

参见[推理格式](/concepts/inference-formats/)。

## M

### MacroExpander

Python [智能体 SDK](#agent-sdk)（`a2ui.transformers.macros`）中的一个非对称组件目录与消息转换器，允许开发者使用 `@macro` 装饰器在服务端定义粗粒度的复合组件，并在线上传输之前将其降级为标准[组件目录](#catalog)原语。

`MacroExpander.transform_to_inference_catalog` 使用由 `@macro` 函数类型注解和文档字符串合成的组件模式来扩充基础组件目录，以供模型提示使用；`MacroExpander.transform_to_transport` 将模型发出的宏组件展开为原语 `createSurface` 和 `updateComponents` 子树，因此客户端[渲染器](#renderer)无需自定义控件代码。

参见[使用宏](/guides/macros/)和[智能体 SDK](/concepts/sdks/#agent-sdk)。

### MessageProcessor

各语言[核心 SDK](#core-sdk) 中的有状态控制器类（Kotlin 中为 `A2uiMessageProcessor`），用于处理传入的 [`agent_to_renderer`](#agent_to_renderer)（以及 v0.9.1 的 `server_to_client`）消息流。

`MessageProcessor` 根据已注册的[组件目录](#catalog)校验传入载荷，变更响应式界面面和[数据模型](#data-model)状态容器（`SurfaceGroupModel`、`SurfaceModel`、`ComponentModel` 和 `DataModel`，在 Swift 中命名为 `SurfaceViewModel`，在 Kotlin 中为 `A2uiCoreSurfaceGroupModel`、`A2uiCoreSurfaceModel`、`A2uiCoreComponentRegistry` 和 `A2uiCoreDataModel`，其中 `compose-runtime` 中为 `A2uiComponentModel`），解析 JSON Pointer 和 [`@call`](#call) 表达式，强制执行函数调用方和用户激活规则，发出出站 [`renderer_to_agent`](#renderer_to_agent) 消息（`action`、`callAgentFunction`、`rendererFunctionResponse` 和 `error`），并构建渲染器[能力](#capabilities)和 `a2uiRendererDataModel` 元数据快照。

参见[核心 SDK](/concepts/sdks/#core-sdk)和[如何将 A2UI 集成到客户端](/guides/client-integration/)。

## N### NoAI 信息

由应用程序归类为 AI 模型和[智能体](#agent)无法访问的数据，例如支付卡详细信息、凭据或受监管的个人记录。

哪些字段算作 NoAI 信息取决于产品和工作流（例如，在计费应用中，病史可能被排除在 AI 上下文之外，而在临床诊断工具中则是必需的）。在生成式 UI 界面中，将 NoAI 输入保持在绑定到智能体的 [`Event`](#event) `context` 映射之外、保持在可通过 [`callAgentFunction`](#callagentfunction) 路由到智能体的函数调用参数之外，并使其远离 `"sendDataModel": true` 界面面（同时在视觉上区分 AI 连接的输入与私有输入），可以让最终用户看到哪些数据可以到达模型。

参见数据模型与数据绑定中的[将状态同步回智能体](/concepts/data-binding/#synchronizing-state-back-to-the-agent)。

## P

### @path

[`DataBinding`](/specification/v1.0/schemas/#common_types.json/$defs/DataBinding) 对象中的保留 v1.0 协议指令键，它使用 [RFC 6901 JSON Pointer](https://datatracker.ietf.org/doc/html/rfc6901) 指向界面面[数据模型](#data-model)中的某个值，例如 `{"@path": "/reservation/guestEmail"}`。

以 `/` 开头的路径从界面面数据模型的根解析，而不带前导斜杠的路径（例如 `{"@path": "guestName"}`）则相对于外层 [`ChildList`](#childlist) 集合模板中的当前项解析。在 v0.9.1 中，`DataBinding` 使用不带 `@` 前缀的 `"path"`（[`common_types.json#/$defs/DataBinding`](/specification/v0.9.1/schemas/#common_types.json/$defs/DataBinding)）。即使在 v1.0 中，`updateDataModel.path` 和 `ChildList` 模板 `path` 也使用普通的 `"path"`，因为它们是固定的模式字段，而不是动态值联合。

参见[数据绑定](#data-binding)、[数据模型与数据绑定](/concepts/data-binding/)以及协议规范中的[路径解析与作用域](/specification/v1.0-a2ui/#path-resolution--scope)。

## R

### 渲染器

宿主应用程序内部的客户端运行时，它通过[能力](#capabilities)声明支持的[组件目录](#catalog)，通过 [`MessageProcessor`](#messageprocessor) 应用 [`agent_to_renderer`](#agent_to_renderer) 消息，通过[框架适配器](#framework-adapter)将[界面面](#surface)渲染为原生控件，维护每个界面面的[数据模型](#data-model)，运行本地[函数](#function)，并将 [`renderer_to_agent`](#renderer_to_agent) 消息发送回[智能体](#agent)。

参见[渲染器 SDK](/concepts/sdks/#renderer-sdk)和[如何将 A2UI 集成到客户端](/guides/client-integration/)。

### renderer_to_agent

用于从[渲染器](#renderer)发送到[智能体](#agent)的消息的 v1.0 协议[信封模式](#envelope-schema)（[`renderer_to_agent.json`](/specification/v1.0/schemas/#renderer_to_agent.json)）。在 v0.9.1 中，此信封模式名为 [`client_to_server.json`](/specification/v0.9.1/schemas/#client_to_server.json)。

每条 v1.0 `renderer_to_agent` 消息都会设置 `"version": "1.0"`（v0.9.1 使用 `"version": "v0.9"` 或 `"v0.9.1"`），并同时包含以下四个消息键之一：

1. [`action`](/specification/v1.0/schemas/#renderer_to_agent.json/properties/action) 分派用户触发的 [`Event`](#event) 及其解析后的 `context`。
2. [`callAgentFunction`](#callagentfunction)（v1.0 新增）请求远程执行智能体侧的[函数](#function)。
3. [`rendererFunctionResponse`](/specification/v1.0/schemas/#renderer_to_agent.json/properties/rendererFunctionResponse)（v1.0 新增）为智能体发起的 [`callRendererFunction`](#callrendererfunction) 请求返回 `value` 或 `error`。
4. [`error`](/specification/v1.0/schemas/#renderer_to_agent.json/properties/error) 报告验证错误（`VALIDATION_FAILED`、`UNALLOWED_PARENT`、`UNALLOWED_CHILD`）或运行时故障（`EXPRESSION_ERROR`、`EXECUTION_ERROR`、`INTEGRITY_ERROR`、`INVALID_FUNCTION_CALL`），使智能体能够提示模型进行自我纠正。

参见[消息](/concepts/messages/)以及协议规范中的[渲染器到智能体的事件消息](/specification/v1.0-a2ui/#renderer-to-agent-event-messages)。

## S

### 界面面

一个隔离的、不可嵌套的 UI 区域，通过 [`createSurface`](/specification/v1.0/schemas/#agent_to_renderer.json/$defs/CreateSurfaceMessage) 使用全局唯一的 `surfaceId` 创建，填充以 `"id": "root"` 为根的扁平邻接表形式的[组件](#component)，由其自己的[数据模型](#data-model)支持，并通过 [`deleteSurface`](/specification/v1.0/schemas/#agent_to_renderer.json/$defs/DeleteSurfaceMessage) 移除。

创建界面面会隐式实例化保留的不可变 `Surface` 容器（[`common_types.json#/$defs/Surface`](/specification/v1.0/schemas/#common_types.json/$defs/Surface)），其值为 `"child": "root"`。界面面不能相互嵌套，但宿主应用程序可以同时显示多个界面面（例如聊天时间线中的独立卡片或仪表板中的面板）。

参见[概述：A2UI 的工作原理](/concepts/overview/)、[消息](/concepts/messages/)以及协议规范中的 [`createSurface`](/specification/v1.0-a2ui/#createsurface)。