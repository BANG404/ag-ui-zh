# 社区项目

> 由社区维护的、围绕 A2UI 协议构建的渲染器、组件目录、智能体库和工具。

规范 URL：https://a2ui.org/ecosystem/renderers/

社区作者和组织维护围绕 A2UI 协议构建的客户端渲染器、领域组件目录、服务端库以及相关的生成式 UI 工具。

> **注意**
  此处列出的第三方项目由其各自的作者和组织维护，而非由 A2UI 核心维护者维护。请查看每个仓库以了解许可证条款、协议版本支持和发布状态。

> **注意**
  有关由 A2UI 团队维护的第一方 SDK，请参阅 [SDK](/concepts/sdks/) 页面，其中涵盖官方 [Core SDK](/concepts/sdks/#core-sdk)、[Agent SDK](/concepts/sdks/#agent-sdk)（TypeScript、Python、Dart）以及 [Renderer SDK](/concepts/sdks/#renderer-sdk)（Flutter、React、Lit、Angular、SwiftUI 和 Jetpack Compose）包。

## 社区渲染器

下表列出了由社区在 Web、移动端、桌面端和终端环境中实现并维护的客户端渲染器。

| 渲染器                                                                                                                                                                                                                             | 平台 / 框架                                      | 版本         | 状态       | 描述                                                                                                       |
| :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------- | :--------------- | :----------- | :---------------------------------------------------------------------------------------------------------------- |
| **[easyops-cn/a2ui-sdk](https://github.com/easyops-cn/a2ui-sdk)**<br />(`@a2ui-sdk/react`) · [文档](https://a2ui-sdk.js.org/)                                                                                                        | React (Web)                                               | `v0.8`           | 活跃       | 使用 Radix UI 原语和 Tailwind CSS 样式的 React 渲染器。                                                 |
| **[lmee/A2UI-Android](https://github.com/lmee/A2UI-Android)**                                                                                                                                                                        | Android (Compose)                                         | `v0.8`           | 活跃       | 覆盖 Android 5.0+ 的 Jetpack Compose 渲染器，包含 20 多个组件并支持无障碍功能。                     |
| **[sivamrudram-eng/a2ui-react-native](https://github.com/sivamrudram-eng/a2ui-react-native)**                                                                                                                                        | React Native                                              | `v0.8`           | 活跃       | 支持 iOS 和 Android 客户端的 React Native 渲染器，基于单一 TypeScript 代码库。                       |
| **[zhama/a2ui](https://www.npmjs.com/package/@zhama/a2ui)**                                                                                                                                                                          | React (Web)                                               | `v0.8`           | 活跃       | 发布在 npm 上的 React Web 渲染器。                                                                              |
| **[jem-computer/A2UI-react](https://github.com/jem-computer/A2UI-react)**                                                                                                                                                            | React (Web)                                               | `v0.8`           | 活跃       | 社区 React Web 渲染器实现。                                                                      |
| **[BBC6BAE9/a2ui-swift](https://github.com/BBC6BAE9/a2ui-swift)**                                                                                                                                                                    | Apple 原生 (SwiftUI, UIKit, AppKit)                     | `v0.8`, `v0.9.x` | 活跃       | 遵循 Human Interface Guidelines 的 Apple 原生渲染器，适用于 iOS、iPadOS、macOS、tvOS、visionOS 和 watchOS。   |
| **[shawnwang15/a2ui-vue](https://github.com/shawnwang15/a2ui-vue)**<br />(`a2ui-vue`) · [文档](https://shawnwang15.github.io/a2ui-vue/en/)                                                                                           | Vue (Web)                                                 | `v0.8`, `v0.9.x` | 活跃       | 带有交互式文档和演示的 Vue Web 渲染器。                                                        |
| **[AGenUI/AGenUI](https://github.com/AGenUI/AGenUI)**<br />[网站](https://genui.amap.com/)                                                                                                                                        | iOS, Android, HarmonyOS                                   | `v0.9.x`         | 活跃       | 由共享 C++ 核心驱动的跨平台原生渲染器，包含自定义 Table、Carousel 和 Web 组件。     |
| **[lynx-family/lynx-stack](https://github.com/lynx-family/lynx-stack/tree/main/packages/genui/a2ui)**<br />(`@lynx-js/genui`) · [文档](https://lynxjs.org/react/genui/a2ui.html) · [演练场](https://lynx-stack.dev/genui/#/a2ui) | Lynx (Mobile, Web, Desktop)                               | `v0.9.x`         | 活跃       | 用于跨平台应用的 ReactLynx 渲染器，通过 MessageStore 处理消息。                               |
| **[BoteAI/a2ui](https://github.com/BoteAI/a2ui)**<br />(`@boteai/a2ui-render`)                                                                                                                                                       | React (Web)                                               | `v0.8`, `v0.9.x` | 活跃       | 社区 React 渲染器包。                                                                                 |
| **[kokoro-ele/a2ui-ink](https://github.com/kokoro-ele/a2ui-ink)**<br />(`@evanyu/a2ui-ink`)                                                                                                                                          | 终端 / CLI (Ink)                                      | `v0.9.x`         | 活跃       | 基于 Ink 构建的终端 UI 渲染器，用于在命令行环境中渲染 A2UI 组件。                     || **[charmbracelet/a2tea](https://github.com/charmbracelet/a2tea)** · [文档](https://joestump-agent.github.io/a2tea/)                                                                                                                  | Go / 终端 (Bubble Tea)                                | `v0.9.x`         | 活跃       | Go 终端渲染器桥接，将 A2UI 界面面映射为可交互的 Bubble Tea 组件。                           |
| **[muncus/a2term](https://github.com/muncus/a2term)**                                                                                                                                                                                | Go / 终端 (Bubble Tea + A2A)                          | `v0.9.x`         | 活跃       | 面向 A2A 智能体的 Go 终端客户端，在可用键盘导航的标签页中渲染可交互的 A2UI 界面面。              |
| **[yessGlory17/generative-mui](https://github.com/yessGlory17/generative-mui)**<br />(`@yessglory/generative-mui-react`)                                                                                                             | React + Material UI (Web)                                 | `v0.9.x`         | 活跃       | Material UI 渲染器，继承宿主应用的 ThemeProvider，并带有校验检查和流式占位符。 |
| **[ChaliceForAuri/a2ui-svelte](https://github.com/ChaliceForAuri/a2ui-svelte)**<br />(`svelte-a2ui`) · [演示](https://chaliceforauri.github.io/a2ui-svelte/)                                                                         | Svelte 5 (Web)                                            | `v1.0`           | 活跃       | 面向 v1.0 规范的 Svelte 5 runes 渲染器，支持 HTTP JSONL/SSE 和 A2A 传输。                    |
| **[Language-Lit/material3-expressive-a2ui](https://github.com/Language-Lit/material3-expressive-a2ui)**<br />(`@language-lit/material3-expressive-a2ui`)<br />[演示与文档](https://m3e.language-lit.com/a2ui/)                      | React + Material 3 Expressive (Web)                       | `v0.9.x`, `v1.0` | 活跃       | 基于 `@a2ui/web_core` 构建的 Material 3 Expressive React 渲染器。                                                   |
| **[BinaryTape/a2ui-kmp](https://github.com/BinaryTape/a2ui-kmp)**<br />(`ai.littlepress.a2ui:material3-a2ui`)<br />[Maven](https://central.sonatype.com/artifact/ai.littlepress.a2ui/material3-a2ui)                                 | Compose Multiplatform (Android, desktop JVM, iOS)         | `v0.9.x`         | 活跃       | Google Jetpack Compose 渲染器的移植版；提供官方 Android 制品，以及桌面端和 iOS 的上游源码。      |
| **[uny/a2ui-compose](https://github.com/uny/a2ui-compose)**<br />(`dev.ynagai.a2ui:a2ui-material3`)<br />[文档](https://uny.github.io/a2ui-compose/) · [Maven](https://central.sonatype.com/namespace/dev.ynagai.a2ui)               | Compose Multiplatform (Android, iOS, desktop, macOS, Web) | `v1.0`           | 活跃       | 面向桌面端、移动端和 Web 的 Compose Multiplatform 渲染器，基于单一代码库。                               |
| **[lbb00/a2ui-miniprogram](https://github.com/lbb00/a2ui-miniprogram)**<br />(`a2ui-miniprogram`) · [npm](https://www.npmjs.com/package/a2ui-miniprogram)                                                                            | 微信小程序                                       | `v0.9.x`, `v1.0` | 活跃       | 微信小程序渲染器，覆盖全部 18 个基础组件目录组件、客户端 RPC 和组件泛型。        |
| **[josechudev/streamlit-a2ui](https://github.com/josechudev/streamlit-a2ui)**<br />(`streamlit-a2ui`) · [PyPI](https://pypi.org/project/streamlit-a2ui/)                                                                             | Streamlit (Python, Web)                                   | `v1.0`           | 活跃       | 封装官方 `@a2ui/react` 渲染器的 Streamlit 组件；操作会返回 Python。                       |
| **[xpert-ai/a2ui-react](https://www.npmjs.com/package/@xpert-ai/a2ui-react)**<br />(`@xpert-ai/a2ui-react`)                                                                                                                          | React (Web)                                               | —                | 早期阶段  | 使用 ShadCN UI 组件构建的 React 渲染器。                                                                   |
| **[josh-english-2k18/a2ui-3d-renderer](https://github.com/josh-english-2k18/a2ui-3d-renderer)**                                                                                                                                      | WebGL / Three.js                                          | —                | 实验性 | 面向 A2UI 界面面的 Three.js 和 WebGL 3D 渲染器。                                                                 |
| **[AINative-Studio/ai-kit-a2ui](https://github.com/AINative-Studio/ai-kit-a2ui)**                                                                                                                                                    | React (Web)                                               | —                | 早期阶段  | 为 AIKit 框架设计的 React 和 ShadCN 渲染器。                                                       |
| **[Dhaulagiri/ember-a2ui](https://github.com/Dhaulagiri/ember-a2ui)**<br />[演示](https://dhaulagiri.github.io/ember-a2ui/)                                                                                                          | Ember (Web)                                               | `v0.9.x`, `v1.0` | 实验性 | 基于 `@a2ui/web_core` 构建的 Ember 渲染器；自定义组件目录组件可以是 Glimmer 组件。                    |

## 智能体库

以下服务端库可协助生成和校验 A2UI 载荷：

| 项目                                                                                                                                                            | 语言   | 状态 | 描述                                                                                                                                                                 |
| :----------------------------------------------------------------------------------------------------------------------------------------------------------------- | :--------- | :----- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **[Max-Health-Inc/prefab](https://github.com/Max-Health-Inc/prefab)**<br />(`@maxhealth.tech/prefab`) · [文档](https://max-health-inc.github.io/prefab/guide/a2ui) | TypeScript | 活跃 | 服务端组件库，可从类型化组件树生成 A2UI 载荷，校验组件目录兼容性，并通过 MCP 以 `a2ui://` 资源形式提供 A2UI。 |
| **[satorunooshie/a2ui-go](https://github.com/satorunooshie/a2ui-go)**                                                                                              | Go         | 活跃 | 传输无关的 Go (`v0.9.1`) 服务端原语，用于模式校验、消息解码和操作路由。                                                             || **[tmc/a2ui](https://github.com/tmc/a2ui)** · [pkg.go.dev](https://pkg.go.dev/github.com/tmc/a2ui)                                                                 | Go         | 活跃 | Go (`v0.9.x`) 协议类型定义和流式 JSONL 解析器 (`a2uistream`)。                                                                                          |

## 组件目录和组件库

以下项目发布特定领域的组件目录，以及使用这些目录的渲染器和智能体代码：

| 项目                                                                                                                                                                                                                                                   | 平台                                                          | 版本 | 状态       | 描述                                                                                                                                                                                                                          |
| :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------- | :------- | :----------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **[googlemaps/a2ui](https://github.com/googlemaps/a2ui)**<br />(`@googlemaps/a2ui`, `maui-a2ui-python`) · [文档](https://developers.google.com/maps/ai/agentic-ui-toolkit) · [示例](https://github.com/googlemaps-samples/a2ui)                        | Web (Lit)、Android (Views)、iOS (SwiftUI)、Python 智能体 (ADK, A2A) | `v0.9.x` | 实验性 | Google Maps Platform 智能体 UI 工具包。通过 `GoogleMap` 和 `PlaceDetailsCompact` 组件扩展基础组件目录，使智能体能够显示地图、路线和地点详情。                                                         |
| **[diegolopezrm/quincena](https://github.com/diegolopezrm/quincena)** · [演示](https://diegolopezrm.github.io/quincena/)                                                                                                                                  | Flutter (Android、iOS、Web)                                        | `v0.9`   | 活跃       | 个人财务应用，智能体使用由二十个财务组件和六个函数构建的界面进行回答，全部使用 genui_gen 生成。                                                                                       |
| **[AgnosticUI/agnosticui](https://github.com/AgnosticUI/agnosticui)**<br />(`@agnosticui/a2ui-lit`, `@agnosticui/a2ui-react`, `@agnosticui/a2ui-vue`) · [文档](https://agnosticui.com/docs/a2ui) · [组件目录](https://agnosticui.com/a2ui/v1/catalog.json) | Web (Lit、React、Vue 3)                                            | `v1.0`   | 活跃       | 包含 25 个组件的 A2UI `v1.0` 组件目录（`AgText`、`AgCard`、`AgInput`、`AgCombobox`、`AgMessageBubble` 等）以及多框架 Light-DOM 渲染器，具有 22 种运行时 CSS 皮肤、双向 `@path` 绑定和原生 FACE 表单验证。 |

## 相关生成式 UI 项目

以下项目是与 A2UI 协议交互或支持该协议的相关生成式 UI 工具：

| 项目                                                                                                                                                               | 平台                                   | 描述                                                                                                                                                                                                                                                                                          |
| :-------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :----------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **[vercel-labs/json-render](https://github.com/vercel-labs/json-render)**<br />(`@json-render/*`) · [文档](https://json-render.dev/)                                  | React、Vue、Svelte、Solid、React Native    | Vercel 的生成式 UI 框架，使用其自有 JSON 模式，配合基于 Zod 的组件目录、流式传输和跨平台渲染；包含一个 [A2UI 适配器](https://json-render.dev/docs/a2ui)。                                                                                           |
| **[thesysdev/openui](https://github.com/thesysdev/openui/tree/main/packages/a2ui)**<br />(`@openuidev/a2ui`) · [文档](https://www.openui.com/docs/api-reference/a2ui) | 框架无关核心，带 React 适配器 | OpenUI 的实验性生成式 UI 配置，遵循 A2UI v1.0 界面面和信封生命周期，但将组件更新作为 [OpenUI Lang](https://www.openui.com/docs/openui-lang) 语句发送，而非基础组件目录 JSON（开箱即用时不兼容标准 A2UI 智能体）。 |
| **[diegolopezrm/genui_gen](https://github.com/diegolopezrm/genui_gen)**<br />(`genui_gen`) · [文档](https://diegolopezrm.github.io/genui_gen/)                        | Flutter                                    | `a2ui_flutter` 组件目录的代码生成器：为控件添加注解，运行 `build_runner`，即可获得一个组件，其 JSON 模式、构建器和示例均来自其构造函数。适用于 v0.9 和 v1.0 组件目录。                                                                                         |

## 社区展示与贡献

A2UI 项目欢迎社区提交和第三方工具。

### 如何提交项目

按照以下步骤提交渲染器、库或工具以纳入本目录：

1. 在 GitHub 上创建 [a2ui-project/a2ui](https://github.com/a2ui-project/a2ui) 仓库的分支。
2. 如果尚未签署，请签署 [Google 贡献者许可协议](https://cla.developers.google.com/)。
3. 将你的项目行添加到 `docs/site/src/content/docs/ecosystem/renderers.mdx`，包含包详情、平台支持、支持的协议版本和仓库链接。
4. 针对 `a2ui-project/a2ui` 发起拉取请求，附上项目描述以及验证详情或演示链接。
5. 在 [GitHub Discussions](https://github.com/a2ui-project/a2ui/discussions) 上分享你的项目，可选附上演示视频或演示讲解。

### 收录标准

提交内容将根据以下准则进行评估：1. 项目应具有开源仓库，通常采用 Apache 2.0 或 MIT 许可证。
2. 文档必须明确说明支持的协议版本（`v0.8`、`v0.9` / `v0.9.1` 或 `v1.0`）。
3. 客户端渲染器应支持核心布局、文本、输入和操作组件。
4. 仓库应包含清晰的安装说明和一个最小可运行示例。
5. 项目应体现活跃维护。不再维护的项目应标记为已归档。

### 行为准则与参与

所有社区成员和贡献者都应遵循 [Google 开源社区准则](https://opensource.google/conduct/)，如 [CONTRIBUTING.md](https://github.com/a2ui-project/a2ui/blob/main/CONTRIBUTING.md) 中所述。

如需讨论和一般性问题，请参与 [GitHub Discussions](https://github.com/a2ui-project/a2ui/discussions)。

如需报告缺陷或功能请求，请使用 [GitHub Issues](https://github.com/a2ui-project/a2ui/issues)。

如需报告安全漏洞，请勿公开提交 issue。请遵循 [Google 漏洞报告](https://g.co/vulnz) 中的说明，或私下联系项目维护者。