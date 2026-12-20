# 使用 A2UI 构建。

Google 及其他公司的团队在其产品中使用 A2UI。以下是他们构建的内容。

## 在 Google 及整个行业中的落地应用。

* [Alation AIOS](/built-with-a2ui/#alation)
* [ByteDance

  Lynx](/built-with-a2ui/#bytedance)
* [Atlassian

  Jira](/built-with-a2ui/#atlassian)
* [Gemini

  Gemini Notebook](/built-with-a2ui/#gemini-notebook)
* [Google Cloud

  Inside Gemini](/built-with-a2ui/#gemini-enterprise)

> Alation 智能操作系统（AIOS）将包含数据、图表和洞察的产物直接带到团队工作的地方，并透明地说明每个数字的来源。A2UI 提供了交互式界面脚手架，使这些产物无论用于 Alation 还是客户已在使用的 AI 助手，都能带来高度定制化、贴合场景的应用体验。

> A2UI 正朝着正确的方向前进：它将模型生成界面的方式与应用渲染界面的方式分离开来。可替换的推理格式和宏使生成保持高效，甚至可以将 LLM 替换为 System 1 模型。在我们的 playground 中，像 Jev 这样的决策模型会选择组件和值，而不是编写文本，然后由 SDK 构建出 A2UI 界面，再由 Lynx 原生渲染。

> A2UI 正在帮助 Bloomberg 为高度交互、由 GenAI 驱动的应用奠定基础。这一平台无关的协议很容易与我们现有的 UI 工具包集成，而数据与 UI 的分离为我们未来定制 AI 解决方案的设计方式提供了有趣的机会。

## 各团队构建了什么

![一个办公用品盈利能力跟踪器信息流，包含指标卡片和条形图，显示在 Claude 对话和 Alation Data Products App 中。](https://a2ui.org/docs-assets/build-with-a2ui--alation-feed.5602582c.webp)

同一个 Alation 信息流在 Claude（左）和 Alation 的 Data Products App（右）中渲染。

Alation·Alation AIOS

<span id="alation"></span>
### Alation 使用 A2UI 在其自有应用以及 Claude 等 AI 助手中展示其 AI 生成的数据信息流。

Alation 智能操作系统（AIOS）使用 A2UI 构建其信息流：指标卡片、图表等。每个图表都可以显示其背后的 SQL 查询和数据。

向 Claude 请求一个关于盈利产品的信息流，该信息流就会在对话中使用 A2UI 渲染指标卡片、图表和自定义组件。同一个包含相同信息的信息流也可以直接在 Alation 中查看，布局几乎完全相同。

* [Alation ↗](https://www.alation.com)

![Lynx GenUI Playground，左侧是 A2UI 的 createSurface 和 updateComponents 消息，右侧是在手机边框中渲染的京都旅行规划器。](https://a2ui.org/docs-assets/build-with-a2ui--lynx-kyoto.47709914.webp)

在 Lynx GenUI Playground 中，A2UI 消息（左）在 Lynx 中原生渲染为京都旅行规划器（右）。

ByteDance·Lynx

<span id="bytedance"></span>
### ByteDance 将 A2UI 渲染器内置到 Lynx 中，Lynx 是其面向移动端、Web 和桌面应用的开源框架。

ByteDance 于 2026 年 6 月发布了面向其跨平台框架 Lynx 的 A2UI 渲染器。Lynx 可保持流式界面的流畅，并附带一组基于其 lynx-ui 库构建的默认组件。

在 Lynx GenUI Playground 中，你可以观看 A2UI 消息的原生渲染效果，例如渲染为一个京都两日游规划器。Lynx 目前支持 A2UI 0.9，并正在与 A2UI 团队合作推进 1.0 和 A2UI Express。

* [Lynx GenUI Playground ↗](https://lynx-stack.dev/genui/#/a2ui)
* [Lynx A2UI 文档 ↗](https://lynxjs.org/next/react/genui/a2ui.html)
* [源代码 ↗](https://github.com/lynx-family/lynx-stack/tree/main/packages/genui/a2ui)

![Jira 中的一个智能体询问要为便签颜色功能编写多少个测试用例，提供四个选项、一个填写其他答案的字段，以及“跳过”和“发送答案”按钮。](https://a2ui.org/docs-assets/build-with-a2ui--jira-follow-up.1451f432.webp)

智能体在 Jira 工作项中向团队询问后续问题。

Atlassian·Jira

<span id="atlassian"></span>
### Atlassian 正在将 A2UI 引入 Jira，团队可以在其中将工作项分配给 AI 智能体。

当智能体需要团队提供后续信息才能完成工作项时（例如缺少某个细节或需要做出决定），它会在工作项中通过交互式卡片提问，团队可以直接在 Jira 中回答。

* [Jira 中的 AI 智能体 ↗](https://www.atlassian.com/software/jira/dev)

![Gemini Notebook 中用于幻灯片演示文稿的两张卡片：一张选项卡片，用于选择演讲者幻灯片或详细演示文稿以及要关注的主题；另一张审核卡片，用于在生成前检查格式、长度、语言、幻灯片重点和视觉风格。](https://a2ui.org/docs-assets/build-with-a2ui--gemini-notebook-slides.135b616d.webp)

Gemini Notebook 中的选项卡片（左）和审核卡片（右）。

Gemini·Gemini Notebook

<span id="gemini-notebook"></span>
### Gemini Notebook 使用 A2UI 卡片在创建幻灯片演示文稿之前确认你的需求。

向 Gemini Notebook 请求一份幻灯片演示文稿，它会回复一张卡片，询问两件事：演讲者幻灯片还是详细演示文稿，以及要关注哪些主题。随后会出现一张审核卡片，列出格式、重点和视觉风格，你可以在生成前进行编辑。

同样的卡片也用于指导 Web 端和移动端的视频概览。

* [Google Cloud 博客Gemini Enterprise 与 A2UI 集成指南 ↗](https://cloud.google.com/blog/topics/developers-practitioners/guide-to-gemini-enterprise-and-a2ui-integration)
* [文档注册和管理 A2UI 智能体 ↗](https://docs.cloud.google.com/gemini/enterprise/docs/a2ui-agents/register-and-manage-an-a2ui-agent)
* [参考A2UI 组件库 ↗](https://docs.cloud.google.com/gemini/enterprise/docs/a2ui-agents/a2ui-component-gallery-reference)
* [教程在 Cloud Run 上托管 A2UI 智能体 ↗](https://docs.cloud.google.com/gemini/enterprise/docs/a2ui-agents/tutorial-host-agent-cloud-run)

Google Cloud·Inside Gemini

<span id="gemini-enterprise"></span>
### Gemini Enterprise 支持组织构建并注册的 A2UI 智能体。

组织可以注册自己的、以 A2UI 响应的智能体。Gemini Enterprise 使用其 A2UI 组件库中的组件渲染这些响应，目前支持 A2UI 0.9.1。

Google Cloud 文档涵盖了注册智能体以及在 Cloud Run 上托管智能体的内容。

## 使用 A2UI 构建你自己的应用。

[5 分钟快速上手→](/quickstart/)[演练场↗](https://go.copilotkit.ai/a2ui-playground)`npx skills add a2ui-project/a2ui`

