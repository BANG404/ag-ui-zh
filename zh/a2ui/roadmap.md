# 路线图

> A2UI 正在构建的工具，用于将生成式 UI 智能体从第一个组件推进到生产环境，以及每个阶段目前可用的内容。

规范 URL：https://a2ui.org/roadmap/

A2UI 路线图描述了我们在协议周边构建的工具，帮助你让生成式 UI（gen-UI）智能体从第一个组件走向生产环境，并在发布后持续改进。

交付一个 gen-UI 智能体涉及五个循环往复的阶段。你构建组件，配置智能体使用这些组件，评估结果，将智能体分发给用户，并监控用户的反馈。监控过程中获得的经验会反馈到下一轮组件工作中，因此这些阶段构成一个循环。

下图展示了这一循环。选择一个阶段，查看该阶段目前可用的内容以及计划中的内容。A2UI CLI 位于中心，因为我们计划让它覆盖每个阶段，这样你或你的编码智能体就可以从终端运行整个循环。

:::note[计划可能变更]
本页描述的是我们正在投入的方向。随着我们从社区中学习，优先级和范围可能会发生变化。
:::

## 构建跨平台组件

我们的目标是让你只需设计一次组件，就能在每个平台上原生渲染。

**现已可用**

1. [目录](/concepts/catalogs/) 使用一份 JSON Schema 描述你的组件和函数，智能体和渲染器都会读取它。[如何定义目录](/guides/defining-a-catalog/) 涵盖了[提示指令和元数据](/guides/defining-a-catalog/#prompt-instructions-and-catalog-metadata)、[使用可复用定义实现主题化](/guides/defining-a-catalog/#reusable-schema-definitions-defs-and-theming)，以及 [CI 中的 schema 一致性测试](/guides/defining-a-catalog/#schema-parity-tests-in-ci)。
2. [基础目录](/concepts/catalogs/#the-basic-catalog) 随每个官方渲染器一同提供，其样式取自宿主框架的主题。参见 [v1.0 基础目录实现指南](/specification/v1.0-basic-catalog-implementation-guide/)。
3. 官方[渲染器](/concepts/sdks/#renderer-sdk) 支持 React、Lit、Angular、Flutter、SwiftUI 和 Jetpack Compose。参见[在渲染器中注册目录](/concepts/catalogs/#registering-a-catalog-in-a-renderer)。
4. [通用 Web 组件](/guides/authoring-universal-components/) 让你只需编写一次自定义 Web 组件，即可在 Lit、React 和 Angular 中注册。
5. [A2UI CLI](https://github.com/a2ui-project/a2ui/tree/main/dart/a2ui_cli) 中的 `a2ui codegen` 命令可根据目录生成类型安全的组件构建器。
6. [A2UI Composer](https://a2ui-project.github.io/composer/) 是一个用于 A2UI 布局的可视化编辑器。

**路线图上的计划**

1. 由你设置样式以匹配你的设计系统、并以声明式方式描述的基础原语。目前自定义组件仍需要在每个原生平台上实现；而描述式原语将省去这一步。
2. 一个运行时模板引擎，它读取组件的描述并在每个平台上原生渲染。
3. 为需要共享业务逻辑（例如校验或定价规则）的组件提供安全沙箱，在这些场景中仅靠声明式描述是不够的。我们将研究一种沙箱，让你只需编写一次该逻辑，就能在每个客户端上安全运行。

## 配置你的智能体

我们的目标是让你的智能体知道何时以及如何使用每个组件。

**目前可用**

1. Python、TypeScript 和 Dart [Agent SDK](/concepts/sdks/#agent-sdk) 中的技能生成器（`SkillGenerator`）会根据你的目录构建 A2UI 技能，其中包含所选推理格式的语法规则，以及你的组件和函数的签名。由于技能来自目录，因此当你的组件发生变化时，技能也会随之变化。参见[生成技能](/concepts/overview/#generate-the-skill)。
2. [目录协商](/concepts/catalogs/#catalog-negotiation-and-multi-catalog-surfaces)会选择每个客户端支持的目录和协议版本。参见[在智能体中使用目录](/concepts/catalogs/#using-a-catalog-in-an-agent)。
3. [推理格式](/concepts/inference-formats/)，例如 Express 和 Direct JSON，可将模型输出编译为标准 A2UI 消息，而无需更改客户端。
4. Agent SDK 会[根据实时界面状态验证输出](/concepts/overview/#compile-and-validate-the-output)，因此错误会在任何内容到达客户端之前返回给模型。
5. 已提供与 Google ADK 和 A2A 协议的集成，[如何将 A2UI 集成到智能体中](/guides/agent-integration/)介绍了其他智能体服务器。
6. 实验性功能：Python 包 `a2ui-agent-experimental` 会将 LLM 在编写界面时做出的布局决策交给决策模型，例如 Google 的 `gemini-decision-2` 或 TypeSafe 的 [Jev](https://docs.typesafe.ai/)，可以一次处理一个决策，也可以通过 `DecisionFormat` 推理格式一次性处理全部决策。参见[如何将决策模型与 A2UI 配合使用](/guides/decision-models/)。[快速、可靠的 A2UI](https://developers.googleblog.com/fast-reliable-a2ui/)介绍了这种方法，[jev2ui](https://github.com/dglazkov/jev2ui) 是一个开源示例（托管为 [Apparite](https://apparite.cnfg.ai/)）。

**路线图**

1. 当目录或推理格式无法编译时，技能生成器提供更清晰的错误处理和诊断信息。
2. 与更多智能体框架集成。

## 评估 gen-UI 质量

我们的目标是让你了解你的智能体是否选择了正确的组件并正确构建了它们。

**目前可用**

1. [A2UI 评估框架](https://github.com/a2ui-project/a2ui/tree/main/eval) 基于 Inspect AI 构建，分三个阶段对照项目自身的数据集对模型输出进行评分：模式与结构验证、确定性断言，以及一个对意图和质量进行评分的 LLM 评判器。参见[评估设计](https://github.com/a2ui-project/a2ui/blob/main/eval/DESIGN.md)。
2. [Token 与延迟基准测试](/concepts/inference-formats/#token-and-latency-benchmarks) 对比了各种推理格式。

**路线图上的内容**

用于评估你自己的智能体和目录的指南与工具，结合以下方法：

1. 确定性规则，用于对照你的目录和场景要求检查载荷。
2. 一个 LLM 评判器，用于评分生成的 UI 是否符合用户的意图。
3. 以工具使用作为评判依据，即查看智能体的工具调用和上下文，检查它是否正确使用了组件。

## 跨平台分发

我们的目标是让一个智能体能够触达用户所在的任何地方。

**目前已可用**

1. 渲染器覆盖 Web 和桌面端（React、Lit 和 Angular）以及移动端（Flutter、SwiftUI 和 Jetpack Compose）。请参阅[如何将 A2UI 集成到客户端](/guides/client-integration/)和 [Android Jetpack Compose 指南](https://developer.android.com/develop/ui/compose/agentic)。
2. MCP 支持双向工作。你可以[在 MCP App 中渲染 A2UI](/guides/a2ui-in-mcp-apps/)，也可以[在 A2UI 界面中嵌入 MCP Apps](/guides/mcp-apps-in-a2ui/)，其中 `McpApp` 已经[与同级 A2UI 组件共享数据路径](/guides/mcp-apps-in-a2ui/#synchronizing-state-and-tool-calls)。[MCP 集成概览](/guides/mcp-overview/)将这些方式与[从 MCP 服务器提供 A2UI 布局](/guides/a2ui-over-mcp/)以及[从 A2UI 调用 MCP 工具](/guides/mcp-catalog/)进行了对比。
3. [社区项目](/ecosystem/renderers/)覆盖了更多框架和平台。

**路线图**

1. 为 MCP Apps 提供更好的工具，这是我们分发的首要重点。首先是在 A2UI 运行于 MCP App 内部时，在 A2UI 组件与 MCP 主机和服务器之间共享状态，以匹配 `McpApp` 在另一方向上已经实现的能力。
2. 提供指南和示例，介绍如何通过 Gemini、Claude 和 ChatGPT 等 AI 助手，以及 Microsoft Teams 和 Slack 等消息应用来分发你的智能体。

## 监控与演进

我们的目标是让你的生成式界面（gen-UI）随着你从用户那里学习而不断改进。

**现已可用**

1. [渲染器到智能体的消息](/concepts/messages/#renderer-to-agent-messages)已经将用户操作和函数结果报告给你的智能体，这为你提供了可记录的事件。参见[处理用户操作](/concepts/overview/#handle-user-actions)。

**路线图规划中**

1. 关于应从生成式界面体验中收集哪些日志的指导，例如渲染出的界面、用户操作、错误和被放弃的流程。
2. 将这些信号转化为设计和组件更新的方法，这会带你回到[构建组件](#build-cross-platform-components)。

## A2UI CLI

[A2UI CLI](https://github.com/a2ui-project/a2ui/tree/main/dart/a2ui_cli) 连接各个阶段。目前，它可以通过 `a2ui codegen` 从目录生成类型安全的组件构建器。我们计划将其扩展到每个阶段：

| 阶段 | CLI 将协助完成的工作 |
| :--------- | :--------------------------------------------------------------- |
| 构建 | 搭建脚手架、生成、预览和发布组件与目录 |
| 配置 | 生成技能并将目录连接到智能体 |
| 评估 | 验证输出并运行评估套件 |
| 分发 | 为原生应用、助手和 MCP Apps 宿主打包智能体 |
| 监控 | 将使用情况和反馈数据拉回你的项目 |

CLI 在终端中运行且可脚本化，因此编码智能体可以直接运行它。该仓库还包含一个 [A2UI 智能体技能](https://github.com/a2ui-project/a2ui/tree/main/skills/a2ui)，用于教会编码智能体如何使用 A2UI。两者结合，使编码智能体能够构建组件、将其接入你的智能体、运行评估、交付结果并读取反馈。

## 协议版本

协议随这套工具链一同演进。[`specification/versions.json`](https://github.com/a2ui-project/a2ui/blob/main/specification/versions.json) 是版本状态的权威来源。

| 版本                                                                      | 状态       |
| :------------------------------------------------------------------------ | :--------- |
| [v1.0](/specification/v1.0-a2ui/)                                         | 当前版本   |
| [v0.9.1](/specification/v0.9.1-a2ui/)                                     | 上一版本   |
| [v0.9](https://github.com/a2ui-project/a2ui/tree/main/specification/v0_9) | 上一版本   |
| [v0.8](https://github.com/a2ui-project/a2ui/tree/main/specification/v0_8) | 已弃用     |

## 参与其中

我们希望与社区共同构建这一项目。欢迎在 [GitHub](https://github.com/a2ui-project/a2ui) 和 [GitHub Discussions](https://github.com/a2ui-project/a2ui/discussions) 中分享反馈、提出功能建议或认领工作。
