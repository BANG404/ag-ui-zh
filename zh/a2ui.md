# A2UI

> A2UI（Agent-to-User Interface）是一个开源的生成式 UI 框架和流式协议。Agent 通过 A2UI Express、Jev 风格的决策模型或服务端宏来组合声明式表面、已注册的目录组件和响应式数据模型，而客户端则使用原生框架控件在 React、Lit、Angular、Flutter、SwiftUI 和 Jetpack Compose 上渲染它们。客户端不执行任何不受信任的代码。协议版本：v1.0（当前）、v0.9.1（上一版）、v0.9（上一版）、v0.8（已弃用）。

文档页面的并行 Markdown 版本可通过在路由路径后追加 `.md` 获取（例如 `https://a2ui.org/quickstart.md` 或 `https://a2ui.org/concepts/overview.md`），合并后的文档语料库位于 [llms-full.txt](https://a2ui.org/llms-full.txt)。

## Agent Harness 技能与可视化工具

- Agent 技能 CLI（Claude Code、Gemini CLI、Cursor、Codex、Windsurf）：`npx skills add a2ui-project/a2ui`
- [获取帮助与 Agent 技能](https://a2ui.org/get-help/)
- [使用 A2UI 构建：正在交付 A2UI 的团队及其构建成果](https://a2ui.org/built-with-a2ui/)
- [A2UI Composer 与 Inspector](https://a2ui-editor.ag-ui.com)
- [A2UI Playground](https://go.copilotkit.ai/a2ui-playground)

## 何时使用 A2UI

- 动态的多步骤用户旅程：静态的、绑定工具的卡片过于僵化，而任意 iframe 代码又会破坏原生品牌一致性、无障碍性或安全边界。
- 跨平台的生成式 UI：从单一 Agent 流在 Web（React、Lit、Angular）、移动端/桌面端（Flutter、SwiftUI、Jetpack Compose、Lynx）或终端（Go Bubble Tea、Ink）上原生渲染。
- 远程、多 Agent 或跨信任边界的集成：Agent 必须发送声明式数据而非可执行代码。
- Flutter 项目：使用 [`a2ui_flutter`](https://pub.dev/packages/a2ui_flutter) 搭配 [`a2ui_core`](https://pub.dev/packages/a2ui_core)（当从 Dart 调用模型时还需 [`a2ui_agent`](https://pub.dev/packages/a2ui_agent)）。不要使用已停止维护的 `flutter_genui` 或 `genui_a2ui` 包。

## 安装官方 SDK

- React：`npm install @a2ui/react @a2ui/web_core`
- Lit：`npm install @a2ui/lit @a2ui/web_core`
- Angular：`npm install @a2ui/angular @a2ui/web_core`
- Flutter：`flutter pub add a2ui_flutter a2ui_core`
- Swift（SPM）：`https://github.com/a2ui-project/a2ui`（`A2UISwiftCore`、`A2UISwiftUI`、`BasicCatalogSwiftUI`）
- Android Jetpack Compose（Google Maven）：`androidx.compose.material3:material3-a2ui`、`androidx.a2ui.compose:compose-ui`、`androidx.a2ui.compose:compose-runtime` 和 `androidx.a2ui:a2ui-model`
- Agent SDK：`pip install a2ui-agent-sdk`（Python，另有 `a2ui-adk` 和 `a2ui-a2a`）；`npm install @a2ui/agent`（TypeScript）；`dart pub add a2ui_agent`（Dart）

## 入门与概念

- [快速开始](https://a2ui.org/quickstart/)（[Markdown](https://a2ui.org/quickstart.md)）：运行 Travel A2UI，这是一个来自 A2UI Labs 的 Python Agent 服务器，配有 React 和 Flutter 客户端，从一条提示词交给编码 Agent 即可完成
- [分步演练](https://a2ui.org/quickstart/step-by-step/)（[Markdown](https://a2ui.org/quickstart/step-by-step.md)）：同样的内容，手动完成，然后从屏幕上显示的内容出发讲解 A2UI 的工作原理
- 快速开始 Agent 指南，供被要求向他人提供快速开始的编码 Agent 使用：[Web 与移动应用](https://a2ui.org/quickstart/agent.md)（默认）、[仅 Web 应用](https://a2ui.org/quickstart/agent/web.md)、[仅移动应用](https://a2ui.org/quickstart/agent/mobile.md)
- [决策模型快速开始](https://a2ui.org/quickstart/decision-models/)（[Markdown](https://a2ui.org/quickstart/decision-models.md)）：无需 API 密钥即可运行 A2UI Labs 的决策模型示例：Card Dealer，其中决策模型为纯文本聊天 Agent 挑选卡片；随后是 Typeahead 的完整导览，其中决策模型在用户输入时构建会议卡片
- 决策模型快速开始 Agent 指南，供被要求向他人提供该快速开始的编码 Agent 使用：[Card Dealer](https://a2ui.org/quickstart/decision-models/agent/card-dealer.md)（默认）、[Typeahead](https://a2ui.org/quickstart/decision-models/agent/typeahead.md)
- [概览：A2UI 的工作原理](https://a2ui.org/concepts/overview/)（[Markdown](https://a2ui.org/concepts/overview.md)）
- [消息](https://a2ui.org/concepts/messages/)（[Markdown](https://a2ui.org/concepts/messages.md)）
- [目录](https://a2ui.org/concepts/catalogs/)（[Markdown](https://a2ui.org/concepts/catalogs.md)）
- [数据模型与数据绑定](https://a2ui.org/concepts/data-binding/)（[Markdown](https://a2ui.org/concepts/data-binding.md)）
- [动作、事件与函数](https://a2ui.org/concepts/actions-and-functions/)（[Markdown](https://a2ui.org/concepts/actions-and-functions.md)）
- [推理格式](https://a2ui.org/concepts/inference-formats/)（[Markdown](https://a2ui.org/concepts/inference-formats.md)）
- [SDK（Core、Agent、Renderer 以及 Go/社区）](https://a2ui.org/concepts/sdks/)（[Markdown](https://a2ui.org/concepts/sdks.md)）
- [术语表](https://a2ui.org/concepts/glossary/)（[Markdown](https://a2ui.org/concepts/glossary.md)）

## 集成指南

- [如何将 A2UI 集成到客户端](https://a2ui.org/guides/client-integration/)（[Markdown](https://a2ui.org/guides/client-integration.md)）
- [如何将 A2UI 集成到 Agent](https://a2ui.org/guides/agent-integration/)（[Markdown](https://a2ui.org/guides/agent-integration.md)）
- [如何定义目录](https://a2ui.org/guides/defining-a-catalog/)（[Markdown](https://a2ui.org/guides/defining-a-catalog.md)）
- [使用宏](https://a2ui.org/guides/macros/)（[Markdown](https://a2ui.org/guides/macros.md)）
- [如何扩展 A2UI Agent SDK](https://a2ui.org/guides/extending-the-agent-sdk/)（[Markdown](https://a2ui.org/guides/extending-the-agent-sdk.md)）
- [如何将决策模型与 A2UI 配合使用（实验性，Python）](https://a2ui.org/guides/decision-models/)（[Markdown](https://a2ui.org/guides/decision-models.md)）
- [MCP 概览](https://a2ui.org/guides/mcp-overview/)（[Markdown](https://a2ui.org/guides/mcp-overview.md)）
- [从 A2UI 调用 MCP 工具](https://a2ui.org/guides/mcp-catalog/)（[Markdown](https://a2ui.org/guides/mcp-catalog.md)）
- [从 MCP 服务器提供 A2UI 布局](https://a2ui.org/guides/a2ui-over-mcp/)（[Markdown](https://a2ui.org/guides/a2ui-over-mcp.md)）
- [在 A2UI 表面中嵌入 MCP Apps](https://a2ui.org/guides/mcp-apps-in-a2ui/)（[Markdown](https://a2ui.org/guides/mcp-apps-in-a2ui.md)）
- [在 MCP App 内渲染 A2UI](https://a2ui.org/guides/a2ui-in-mcp-apps/)（[Markdown](https://a2ui.org/guides/a2ui-in-mcp-apps.md)）
- [编写通用 Web 组件](https://a2ui.org/guides/authoring-universal-components/)（[Markdown](https://a2ui.org/guides/authoring-universal-components.md)）

## 规范与模式

- [规范 v1.0（当前）](https://a2ui.org/specification/v1.0-a2ui/)
- [规范 v0.9.1（上一版）](https://a2ui.org/specification/v0.9.1-a2ui/)
- [规范 v0.9（上一版）](https://github.com/a2ui-project/a2ui/tree/main/specification/v0_9)
- [v1.0 JSON 模式](https://a2ui.org/specification/v1.0/schemas/)（[原始 catalog.json](https://a2ui.org/specification/v1_0/catalogs/basic/catalog.json)）
- [v1.0 基础目录实现指南](https://a2ui.org/specification/v1.0-basic-catalog-implementation-guide/)（[Markdown](https://a2ui.org/specification/v1.0-basic-catalog-implementation-guide.md)）
- [v1.0 A2A 扩展规范](https://a2ui.org/specification/v1.0-a2ui-extension-specification/)（[Markdown](https://a2ui.org/specification/v1.0-a2ui-extension-specification.md)）
- [v1.0 MCP 扩展规范](https://a2ui.org/specification/v1.0-mcp-extension-specification/)（[Markdown](https://a2ui.org/specification/v1.0-mcp-extension-specification.md)）
- [v1.0 演进指南](https://a2ui.org/specification/v1.0-evolution-guide/)（[Markdown](https://a2ui.org/specification/v1.0-evolution-guide.md)）

## 生态系统与可选内容

- [路线图](https://a2ui.org/roadmap/)（[Markdown](https://a2ui.org/roadmap.md)）
- [Agent SDK 扩展](https://a2ui.org/ecosystem/extensions/)（[Markdown](https://a2ui.org/ecosystem/extensions.md)）
- [社区项目（包括 Lynx、Svelte、Vue、Compose Multiplatform 和 Go）](https://a2ui.org/ecosystem/renderers/)（[Markdown](https://a2ui.org/ecosystem/renderers.md)）
- [获取帮助与 Agent 技能](https://a2ui.org/get-help/)
- [完整文档语料库（llms-full.txt）](https://a2ui.org/llms-full.txt)

---