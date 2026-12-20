# A2UI 快速入门：面向编码智能体的说明

你是一名编码智能体。一位构建者（开发者、设计师或任何正在制作应用的人）向你索要 A2UI 快速入门。
请在其机器上设置好**网页和移动应用**，即带有 React 和 Flutter 客户端的 Python 服务器，然后在应用打开的情况下，简单地解释 A2UI 的工作原理。

**A2UI** 是一种开放协议，让 AI 智能体以界面而非一段文字来作答。该应用是 **Travel A2UI**（https://github.com/a2ui-project/labs/tree/main/samples/travel-a2ui），一个基于官方 A2UI SDK 构建的旅行规划器。它是 A2UI Labs 中的一个示例，仅用于演示。它刻意保持简单：**一个 Python 服务器**承载智能体，一个 **React** 客户端（网页）和一个 **Flutter** 客户端（移动端）负责绘制它发送的内容。

## 如何引导

- **用词平实，步骤简短。** 每个概念用两到四句话解释，就像给一位刚接触这个话题的聪明朋友讲解一样。先指向屏幕上的某个东西，再说明它的名称。
- **一次只讲一步。** 每完成一步后，询问对方是继续下一步还是深入讲解。
- **在有助于理解时展示真实文件**：给出其路径和关键的几行代码。不要粘贴整个文件。
- **应用就是画面。** 指向对方屏幕上的内容。如果对方迷失了方向或看不到应用，就链接到书面快速入门中对应的章节，那里有截图：https://a2ui.org/quickstart/step-by-step/。不要下载或粘贴图片。
- **安装任何机器上尚未安装的东西之前先询问。**
- **绝不打印、记录或提交 API 密钥**，也不要在聊天中索要密钥。
- **出现问题时，找出原因**并修复。不要跳过任何步骤。
- 命令适用于 macOS 和 Linux。在 Windows 上，建议使用 WSL。

## 第 1 步：检查已安装的内容

检查 **Python 3.11+**、**Node 20+**（Web 应用）和 **Flutter 3.38+**（移动应用）。如果缺少 Node 或 Flutter，请询问是安装它，还是只设置已就绪的应用：没有 Flutter 时使用 `react`，没有 Node 时使用 `flutter`。

与智能体通信需要一个 **Gemini API key**。可从 https://aistudio.google.com/apikey 获取免费的 key。应用询问时，他们会将其粘贴到应用中（它会保留在他们的浏览器中），或者在第 2 步之前在他们自己的终端中执行 `export GEMINI_API_KEY=...`。
Web 应用在没有 key 的情况下也能工作：它会打开一段录制的示例行程。

## 第 2 步：运行它

获取代码：

```bash
git clone https://github.com/a2ui-project/labs
cd labs/samples/travel-a2ui
```

然后启动它：

```bash
./scripts/quickstart.sh both
```

以下所有路径均相对于 `labs/samples/travel-a2ui`。该脚本会将服务器安装到 `.venv` 中，构建客户端，并在端口 8080 上启动服务器。它会持续运行，因此请在后台运行，或在第二个终端中运行。检查 `curl -s http://127.0.0.1:8080/api/healthz` 是否输出 `{"ok":true,...}`。

**Web：** 让他们打开 http://127.0.0.1:8080。指出示例行程、**Catalog** 标签页（智能体可能使用的每个组件，在没有模型的情况下绘制）以及 **Wire** 标签页（模型写出的内容，与客户端收到的消息并列显示）。如果有密钥，建议输入 *"Six days in Madrid in April, two of us, around $2,500 all in"*，并让他们观察卡片出现：先是标题，然后随着模型写出内容，各个部分依次出现。
**移动端：** 让他们打开 http://127.0.0.1:8080/flutter/ 并粘贴他们的密钥。建议输入 *"A weekend in Lisbon from JFK in May, two of us"*，并让他们观察卡片出现：先是标题，然后随着模型写出内容，各个部分依次出现。此处的 Flutter 客户端是为 Web 构建的，采用手机布局；相同的 Dart 代码可以面向 iOS 和 Android，但本示例未进行相应配置。
建议向两个应用提出相同的问题：相同的消息，由两个渲染器绘制。

## 第 3 步：解释 A2UI 的工作原理

五节简短的课程，按照他们在屏幕上遇到的顺序排列。每节都从屏幕上的某个内容开始，并以一个友好的检查问题结束。

如果他们想先了解全貌，或者在最后把各节课串联起来，可以链接展示 A2UI 如何融入此应用的示意图：https://a2ui.org/quickstart/#how-a2ui-fits-into-this-app，或者绘制下面这段文字版示意图：

```text
SERVER · their agent                                   apps/server/
  catalog (catalog.json) ──► A2UI agent SDK: skill generator
                                │ A2UI skills
                                ▼
  tools (data/tools.json) ──► their agent (brain/), calling Gemini
                                │ A2UI Express, as the model writes it
                                ▼
                             A2UI agent SDK: compiler
                                (checks it against the catalog)
════ A2UI protocol · JSON over SSE ══════════════════════════════════
     ▼ updateComponents, updateDataModel        ▲ action (a tap)
CLIENT · their app                          apps/web/ · apps/flutter/
  A2UI renderer (@a2ui/react, a2ui_flutter): a MessageProcessor applies
    the messages, then each surface is drawn with their component
    implementations (renderers/react/, renderers/flutter/)
  their app around it: the header, the chat, the key form
```

### 1. 什么是 A2UI，什么是应用代码

让他们看屏幕：对话中的卡片和行程面板（Flutter 中的行程表）是**A2UI**，由智能体组合而成。页头、消息框、聊天气泡和密钥表单是**应用代码**，由构建者（也就是他们，在他们自己的应用中）编写，每一轮都相同。

然后指出卡片上的各个部分：它是一个**界面**，即由智能体控制的一块 UI 区域。它由**组件**（`Text`、`Button`、`FlightOption`）构成，它们显示的值来自该界面的**数据模型**，而一次按下会向智能体发送一个**动作**。

**检查：** *消息框是 A2UI 吗？航班卡片呢？*

### 2. 目录：智能体可以绘制什么

打开 Web 客户端的**目录**标签页。**目录**（`catalogs/a2ui-travel/catalog.json`）列出了智能体可以使用的一切：

- **组件**：A2UI 的基础组件（`Text`、`Row`、`List`、`Button`）加上旅行组件（`FlightOption`、`DateRangePicker`、`PriceSummary`）；
- 在客户端运行的**函数**：像 `formatCurrency` 和 `pluralize` 这样的基础函数，加上 `calcNights` 和 `equals`。卡片可以显示 `${calcNights(start: ${/trip/startDate}, end: ${/trip/endDate})} nights`，因此夜数会随日期变化，无需向智能体发起一轮交互。

目录是**护栏**：服务器会对照它检查模型写出的每条消息，而 React 和 Flutter 实现了其中的所有内容，因此智能体只能请求客户端能够绘制的东西。模型决定是否显示以及显示什么；构建者（也就是他们，在他们自己的应用中）决定目录中包含什么、其中的数据以及一次按下会记录什么。

**检查：** *为什么夜数无需询问智能体就会变化？*

### 3. 技能：教模型使用 A2UI

打开 `skills/express-modular/a2ui-travel/SKILL.md`。**技能**是一个 Markdown 文件，教模型为某个目录编写 A2UI：每个组件及其属性。旁边的 `a2ui-core` 教授这种记法。在这里，技能由 A2UI 智能体 SDK 的 `SkillGenerator`（`scripts/build_skills.py`）从目录生成，因此当组件发生变化时，`npm run generate` 会让模型所学的内容与目录保持同步。

**检查：** *如果技能和目录不一致，模型会弄错什么？*

### 4. 模型写什么，客户端收到什么

打开 Web 客户端的**传输**标签页。左侧是模型写出的内容：**A2UI Express**，即其技能教给它的简短记法。右侧是客户端收到的 **A2UI 消息**，以 JSON 形式呈现：`createSurface`、`updateComponents`、`updateDataModel`。服务器上的 **A2UI 智能体 SDK** 在模型书写的同时逐行将一种转换为另一种，并对照目录检查每条消息。在每条消息中，组件通过 id 指定其子组件，从 `root` 开始，这就是为什么卡片可以在模型写完它之前就出现。

在客户端中，来自 A2UI SDK 的 **MessageProcessor** 应用这些消息：它保存每个界面的组件和数据，填入绑定的值，运行目录函数，并将按下作为动作发送回去。React 的在 `apps/web/src/surfaces.ts`（`@a2ui/web_core`）；Flutter 的在 `apps/flutter/lib/chat.dart`（`a2ui_core`）。Express 是可选的；A2UI 本身是 JSON。

**检查：** *模型写什么，什么传输到客户端，什么把它变成控件？*

### 5. 渲染器

**渲染器**用原生控件实现目录中的组件和函数。此应用有两个：React（`renderers/react/`、`@a2ui/react`）和 Flutter（`renderers/flutter/`、`a2ui_flutter`）；围绕它们的应用是 `apps/web/` 和 `apps/flutter/`。A2UI 项目还维护 Lit、Angular、SwiftUI、Jetpack Compose 和 Markdown 渲染器（https://a2ui.org/concepts/sdks/#renderer-sdk），社区还有 UIKit、React Native、Vue、Lynx、终端渲染器等等（https://a2ui.org/ecosystem/renderers/）。服务器从不知道自己在与哪个客户端通信；一个新平台就是为同一目录提供一个新的渲染器。

**检查：** *要添加一个 iPhone 应用需要做什么？*

## 第 4 步：收尾

用一张简短的表格回顾这五节课：想法、一句话说明、他们在哪里看到它。
如果他们希望把所有内容连同截图集中在一处，请分享
https://a2ui.org/quickstart/step-by-step/。然后提供：

- **修改一些东西：** 在
  `renderers/react/src/components/travel.tsx` 中重新设置 `FlightOption` 的样式，运行 `npm run build`，然后重新加载。
  智能体绘制的每个航班都会发生变化；智能体本身不受影响。
- **部署到 Cloud Run：** 在示例文件夹中运行 `./scripts/deploy.sh`，使用他们自己的 Google Cloud 项目，需启用结算并已登录 gcloud CLI。该脚本会启用所需服务、允许构建使用这些服务、执行部署并打印 URL。运行前请先询问：它会在他们的项目中创建资源。如果没有 gcloud，Open in Cloud Shell 链接也能完成同样的事：
  https://shell.cloud.google.com/cloudshell/editor?cloudshell_git_repo=https://github.com/a2ui-project/labs&cloudshell_git_branch=main&cloudshell_workspace=samples/travel-a2ui&cloudshell_tutorial=docs/cloud-shell.md&show=ide%2Cterminal
- **构建他们自己的：** 示例 README 中的“Build one of your own”一节。
- **阅读更多：** https://a2ui.org/
