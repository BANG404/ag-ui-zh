# 能力

> 智能体在运行前的声明及其约束范围 — 草案

> [!WARNING]
>
> **草案。** 这是 AG-UI 下一版本（1.1）的工作草案，内容仍可能变化，目前尚无 SDK 实现。当前正式版为 [1.0](https://docs.ag-ui.com/spec/1.0.md)，草案的变化见[主要变更](https://docs.ag-ui.com/spec/draft/changelog.md)。

运行展示智能体*做了什么*。能力声明让消费方在请求前了解智能体*能做什么*，例如能否流式输出推理、暂停等待批准、接受哪些模态、可能委派给哪些子智能体。应用据此设计界面，只在支持文件时显示文件选择器，在支持中断时提供审批入口，无需逐项试探。

[模式](https://docs.ag-ui.com/spec/draft/schema.md#agentcapabilities)定义了 `AgentCapabilities` 的结构，包含若干可选组，每组都是由可选字段构成的对象。本页说明声明的约束。消费方如何*取得*声明不在规定范围内，参见[获取](#retrieval)。

## 声明规则

各组及组内各字段均可选。生产方只需声明相关内容。字段引用的记录仍有自己的要求，例如 `SubagentInfo` 必须有 `name`，`tools.items` 的条目必须是 `Tool`。

**省略字段仅表示未声明。** 智能体未提及 `reasoning` 时，消费方不得据此推断它没有推理能力。要明确表示不支持某项能力，可以将对应布尔字段设为 `false`。

生产方应只声明实际具备的能力。应用依照声明准备运行，虚假声明会误导界面。最小声明也符合规范，无需列出全部能力，但已声明的内容应属实。

声明仅供参考，以事件流为准。消费方不得因收到声明未预期的事件或某项已声明能力未被使用而拒绝事件流或判定运行失败。即使声明了 `reasoning: { supported: false }` 却发出推理事件，也应向生产方反馈，仍需接收事件流。

## 能力组

协议功能按组划分。涉及事件族的组仅预告可能出现的事件，实际约束由对应事件族页面规定。

| 组 | 声明内容 | 规则来源 |
| - | - | - |
| `identity` | 名称、框架、版本、提供方、文档和开放的 `metadata` 对象 | 本页 |
| `transport` | 智能体支持的[传输绑定](https://docs.ag-ui.com/spec/draft/basic/transports.md) | [传输](https://docs.ag-ui.com/spec/draft/basic/transports.md) |
| `tools` | 智能体是否调用工具、自己*提供*哪些工具以及是否接受应用提供的工具 | [工具调用](https://docs.ag-ui.com/spec/draft/events/tool-calls.md) |
| `output` | 结构化输出和可生成的 MIME 类型 | — |
| `state` | 快照、增量、跨运行持久化和长期记忆 | [状态](https://docs.ag-ui.com/spec/draft/events/state.md) |
| `multiAgent` | 委派、移交和可调用的 `subagents` | [子智能体](https://docs.ag-ui.com/spec/draft/events/subagents.md) |
| `reasoning` | 是否输出推理、采用流式传输或加密 | [推理](https://docs.ag-ui.com/spec/draft/events/reasoning.md) |
| `multimodal` | 可接受的 `input` 模态和可生成的 `output` 模态 | [运行输入](https://docs.ag-ui.com/spec/draft/basic/run-input.md#messages)规定 `input`，`output` 见说明 |
| `execution` | 代码执行、沙箱隔离、迭代及时间限制 | — |
| `humanInTheLoop` | 审批、干预、反馈和中断与恢复支持 | [中断与恢复](https://docs.ag-ui.com/spec/draft/basic/patterns/interrupt-resume.md) |
| `custom` | 标准组未涵盖的其他能力 | — |

以下字段还需要在模式说明之外补充几点。

`output.structuredOutput` 表示智能体能按模式组织答案。本版协议没有供消费方提交模式的字段，也没有标记结构化输出的事件。提交模式和返回答案的方式由具体集成决定，消费方不得期望标准事件承载这些内容。

`multimodal.output` 声明智能体能*生成*的内容。本版协议没有定义图像或音频输出，助手消息内容与 `TEXT_MESSAGE_CONTENT` 增量都是文本。应用可通过集成专用通道接收多模态输出，规范未规定传输方式，消费方不得期望标准事件承载此类输出。

`tools.items` 列出*智能体*提供的函数、搜索、代码执行等工具。`RunAgentInput.tools` 则列出*应用*为本次运行提供的工具。二者始终分开，应用不执行智能体自己的工具，应用的工具也不在此声明。

`multiAgent.subagents` 列出可调用的子智能体定义，供选择界面使用。实际调用时才会逐次生成线上标识符 `subagentRunId`，其规则见[子智能体](https://docs.ag-ui.com/spec/draft/events/subagents.md)，无法通过此列表预知。

两个 `transport` 标志也描述了本版未定义的机制。`transport.resumable` 表示按序号恢复中断的流，`transport.pushNotifications` 表示运行结束后继续推送。两种 [HTTP 绑定](https://docs.ag-ui.com/spec/draft/basic/transports.md)都不传序号、不恢复流，也未定义运行后通道。智能体可以为自定义传输声明这些能力，消费方不得期望标准绑定支持它们。

## `identity.metadata` 与 `custom`

两个开放对象用于承载标准字段之外的信息。`identity.metadata` 使用协议的[元数据](https://docs.ag-ui.com/spec/draft/basic/metadata.md)结构，允许任意键和任意 JSON 值，记录集成特有的身份信息。`custom` 用于无法归入标准组的能力。与其他元数据一样，消费方必须保留两者中不认识的键值。协议不赋予它们任何含义。

## 获取

本规范仅定义声明结构及其约束，不规定如何获取。本版传输绑定均不包含能力交换，本页也未新增该机制。实现可调用客户端智能体对象的方法、访问应用自定义端点或使用静态配置。

这是有意为之。定义发现协议牵涉更多承诺，即使没有它，声明结构仍然有用。无论以何种方式提供能力信息，实现都必须使用此结构。

## 错误处理

能力对象不走事件流水线，因而无需按[处理模型](https://docs.ag-ui.com/spec/draft/basic/processing.md)剔除未知内容，但仍要区分*无法识别*与*格式错误*。模式封闭了每个能力对象，遇到本版未定义的组或字段时严格校验会失败。为让旧消费方兼容新智能体，消费方不得因此拒绝声明。能力声明不经过规则执行阶段，保留还是丢弃未知成员由实现决定，两者都合规。已知字段的值违反模式时，例如布尔字段收到字符串，则属于格式错误。消费方不得使用未通过此类校验的声明。

声明仅供参考，缺失或被拒绝都不得阻止运行。无法取得或验证能力时，消费方应按智能体未声明任何能力处理。


本文档由开发者文档平台 [Mintlify](https://mintlify.com) 构建并托管。