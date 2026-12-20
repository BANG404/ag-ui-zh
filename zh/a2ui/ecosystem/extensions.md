# 智能体 SDK 扩展

> 通过 A2UI 智能体 SDK 的公共扩展点对其进行扩展的包，以及如何列出你自己的扩展。

规范 URL：https://a2ui.org/ecosystem/extensions/

智能体 SDK 扩展是一个通过公共扩展点为 A2UI [智能体 SDK](/concepts/sdks/#agent-sdk) 添加行为的包：这些扩展点包括[推理格式](/concepts/inference-formats/)、组件目录转换器、组件目录提供者、宏和消息校验。任何人都可以构建扩展。

扩展运行在智能体侧。它们生成标准的 A2UI [消息](/concepts/messages/)，因此[渲染器](/concepts/sdks/#renderer-sdk)和客户端应用无需任何改动即可与之配合工作。

## 扩展

TypeScript、Python 和 Dart 智能体 SDK 各自都提供推理格式、组件目录转换器、组件目录提供者和消息校验，因此扩展可以面向其中任意一个。

#### Python

| 扩展                                                                      | 维护者 | 状态       | 新增内容                                                                                                                                                                      |
| :----------------------------------------------------------------------------- | :--------- | :----------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`a2ui-agent-experimental`](https://pypi.org/project/a2ui-agent-experimental/) | A2UI 团队  | 实验性 | 使用决策模型构建界面的策略，包括 `DecisionFormat` 推理格式。参见[如何使用决策模型配合 A2UI](/guides/decision-models/)。 |

#### TypeScript

目前尚未列出适用于 TypeScript 智能体 SDK 的扩展。要构建一个扩展，请参见[如何扩展 A2UI 智能体 SDK](/guides/extending-the-agent-sdk/)。

#### Dart

目前尚未列出适用于 Dart 智能体 SDK 的扩展。要构建一个扩展，请参见[如何扩展 A2UI 智能体 SDK](/guides/extending-the-agent-sdk/)。

> **注意**
  标记为实验性的扩展可能在任何版本中发生变更或被移除。升级前请查看其变更日志。

## 构建扩展

[如何扩展 A2UI 智能体 SDK](/guides/extending-the-agent-sdk/) 记录了每个扩展点以及如何打包独立的扩展。`a2ui-agent-experimental` 是一个完整示例：其 `a2ui.experimental.decision.format` 子包使用 `DecisionFormat` 实现 `InferenceFormat`，使用 `DecisionParser` 实现 `Parser`，使用 `DecisionPromptGenerator` 实现 `PromptGenerator`，而它的其他策略则使用 `RendererState` 和 `validate_payload` 校验其输出。

## 列出你的扩展

向 [`a2ui-project/a2ui`](https://github.com/a2ui-project/a2ui) 提交一个拉取请求，在上方对应 SDK 的标签页下为你的扩展添加一行。扩展需满足以下全部条件方可列入：

- 它仅依赖 Core SDK 和智能体 SDK 的公共入口点。
- 其 README 说明了它支持哪些 A2UI 协议版本和哪些智能体 SDK 版本。
- 它具有开源许可证和具名维护者。
- 它仅生成标准的 A2UI 消息，并通过 `RendererState.commit` 或 `validate_payload`（TypeScript 和 Dart 中为 `validatePayload`）进行校验。

此处列出的、非 A2UI 团队维护的扩展由其作者负责。关于社区渲染器、组件目录和工具，请参见[社区项目](/ecosystem/renderers/)。