# 规范

> AG-UI 协议行为规范 — 草案

> [!WARNING]
>
> **草案。** 这是 AG-UI 下一版本（1.1）的工作草案，内容仍可能变化，目前尚无 SDK 实现。当前正式版为 [1.0](https://docs.ag-ui.com/spec/1.0.md)，草案的变化见[主要变更](https://docs.ag-ui.com/spec/draft/changelog.md)。

AG-UI 是一个开放协议，统一智能体与面向用户的应用之间的通信方式。一次请求对应一条有序且带类型的事件流，承载用户能看到的文本、工具调用、推理、共享状态和进度。

本规范依据 [`schema.json`](https://docs.ag-ui.com/spec/draft/schema.json) 中的 JSON Schema 定义权威协议要求，便于阅读的模式版本见[模式参考](https://docs.ag-ui.com/spec/draft/schema.md)。

实现指南、概念和示例见[文档](https://docs.ag-ui.com/introduction.md)。

英文原文中的关键词 MUST、MUST NOT、REQUIRED、SHALL、SHALL NOT、SHOULD、SHOULD NOT、RECOMMENDED、NOT RECOMMENDED、MAY 和 OPTIONAL 仅在全部大写时按 [BCP 14](https://datatracker.ietf.org/doc/html/bcp14)（[RFC2119](https://datatracker.ietf.org/doc/html/rfc2119)、[RFC8174](https://datatracker.ietf.org/doc/html/rfc8174)）解释。译文相应使用“必须”“不得”“必填”“应”“不应”“建议”“不建议”“可以”和“可选”等措辞。

## 本文档的作用

JSON Schema 能说明事件的结构，却无法规定事件到达顺序、实现如何处理未知内容，或何时必须发出警告。本文明确规定这些协议行为。

两者的权威范围严格划分。

* **结构以[模式](https://docs.ag-ui.com/spec/draft/schema.md)为准。** 模式规定有哪些字段、哪些必填、各字段类型及判别字段的允许值。本文引用字段只为说明行为规则，不重复定义结构。结构描述如有出入，以模式为准，本文有误。
* **行为以本文为准。** 排序、生命周期、归属、错误处理和兼容性都无法用模式表达。实现与本文规则冲突，说明实现有缺陷。

## 角色

每条规则都指明约束对象。以下两个角色承担义务。

* **生产方**是任何发出事件流的参与者，例如智能体、代理、桥接器或测试替身。
* **消费方**是任何读取事件流的参与者，例如客户端 SDK、界面、记录器或另一个代理。

同时承担两种角色的参与者在各方向上分别遵守相应规则。

## 合规性

实现满足其角色适用的全部 MUST 和 MUST NOT 要求即为合规。SHOULD 级规则描述良好实践，偏离需要理由，但不构成违规。

逐条流判断合规性。只要生产方发出一次格式错误的运行，即使其他运行全部正确，它也不合规。

## 概览

协议由所有实现共用的基础部分和生产方按需使用的功能组成。

* **[事件模型](https://docs.ag-ui.com/spec/draft/basic.md)** 介绍信封、通用字段和标识符。
* **[运行输入](https://docs.ag-ui.com/spec/draft/basic/run-input.md)** 介绍唯一从应用发往智能体的消息。
* **[元数据](https://docs.ag-ui.com/spec/draft/basic/metadata.md)** 说明各类对象的开放信息通道及合并规则。
* **[事件模式](https://docs.ag-ui.com/spec/draft/basic/patterns.md)** 包括流式传输、快照与增量、中断与恢复。
* **[传输](https://docs.ag-ui.com/spec/draft/basic/transports.md)** 介绍 HTTP + SSE、HTTP + Protobuf 以及自定义绑定必须满足的约定。
* **[处理模型](https://docs.ag-ui.com/spec/draft/basic/processing.md)** 规定先运行中间件，再执行规则。遇到未知内容可继续，已知值格式错误则终止。
* **[版本与兼容性](https://docs.ag-ui.com/spec/draft/basic/versioning.md)** 介绍如何与新旧版本对端通信，以及丢失内容时的义务。
* **[事件流](https://docs.ag-ui.com/spec/draft/events.md)** 介绍八个事件族。

## 安全与信任

AG-UI 将模型输出转化为应用行为。工具调用变成操作，状态事件变成写入，流式内容呈现给用户。这会带来一些协议无法在线上强制执行、但实现者必须处理的责任。

### 关键原则

1. **用户同意与控制。** 应用决定执行什么。执行有副作用的[工具调用](https://docs.ag-ui.com/spec/draft/events/tool-calls.md)前应取得用户明确同意。未经批准时不得声称用户已经批准。
2. **模型输出是不可信输入。** 工具参数、工具结果、[状态](https://docs.ag-ui.com/spec/draft/events/state.md)内容和[透传](https://docs.ag-ui.com/spec/draft/events/passthrough.md)载荷都跨越信任边界。应用必须校验用于操作的数据，不得把流式内容渲染为可执行标记。
3. **数据双向流动。** 每次运行中，状态和消息都经消费方往返。生产方不应在其中放入秘密。消费方应按会话同等保密级别处理推理及加密产物。

### 实现指南

协议本身无法强制执行这些原则。实现者应为影响重大的操作设计同意流程，在每个信任边界校验结构和语义，将渲染与执行隔离，并记录足够的日志以审计智能体代表用户执行的操作。

## 范围

本文规定事件流、运行输入以及交换双方的义务，不规定具体集成接收事件后的处理方式、智能体框架架构或界面渲染方式。

AG-UI 维护 TypeScript、Python 和 .NET 三个官方 SDK。本文的规则对三者同样适用。其他语言绑定由社区维护，声明合规时也须遵守本文，但本文并非从这些实现推导而来。

## 了解更多

> [架构](https://docs.ag-ui.com/spec/draft/architecture.md)
>
> 组件、运行和设计原则。

> [基础协议](https://docs.ag-ui.com/spec/draft/basic.md)
>
> 事件模型、运行输入、模式、传输、处理与版本管理。

> [事件流](https://docs.ag-ui.com/spec/draft/events.md)
>
> 八个事件族及其规则。

> [主要变更](https://docs.ag-ui.com/spec/draft/changelog.md)
>
> 草案相对 1.0 的变化，以及 1.0 相对 0.x 的变化。


本文档由开发者文档平台 [Mintlify](https://mintlify.com) 构建并托管。