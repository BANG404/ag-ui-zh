# 分步演练

> 亲自运行 Travel A2UI，可使用 React Web 客户端、Flutter 移动客户端或两者兼用，然后通过屏幕上的内容、截图和真实输出了解 A2UI 的工作原理。

规范 URL：https://a2ui.org/quickstart/step-by-step/

先运行应用，然后打开应用阅读后半部分：其中的每个概念都是你可以在屏幕上看到的内容。该应用是 A2UI Labs 中的 [samples/travel-a2ui](https://github.com/a2ui-project/labs/tree/main/samples/travel-a2ui)：一个 Python 服务器、一个用于 Web 的 React 客户端和一个用于移动端的 Flutter 客户端。

## 运行它

你需要 **Python 3.11+**，以及用于 Web 应用的 **Node 20+** 和用于移动应用的 **Flutter 3.38+**。

1. 获取代码：

   ```bash
   git clone https://github.com/a2ui-project/labs
   cd labs/samples/travel-a2ui
   ```

2. 启动服务器并同时启动两个客户端：

   ```bash
   ./scripts/quickstart.sh both
   ```

   或者用 `react` 仅启动 Web 应用，或用 `flutter` 仅启动移动应用。该脚本会将服务器安装到 `.venv`，构建客户端（Flutter 大约需要一分钟）并启动服务器。其输出（已精简，你的版本号会有所不同）：

   ```text
   → Checking what is installed
     Python 3.11.18
     node v22.23.4
   → The Python server
     installed into .venv
   → The React client
   ✓ built in 456ms
   → The Flutter client
   ✓ Built build/web
   → Starting on port 8080
     React:   http://127.0.0.1:8080
     Flutter: http://127.0.0.1:8080/flutter/
     No GEMINI_API_KEY set: paste a key into the app when it asks.
   ```

3. 在 [http://127.0.0.1:8080](http://127.0.0.1:8080) 打开 Web 应用，在 [http://127.0.0.1:8080/flutter/](http://127.0.0.1:8080/flutter/) 打开移动应用。

### Web 应用

![React 客户端：对话中的航班卡片，旁边是目前的行程](https://github.com/a2ui-project/a2ui/releases/download/docs-assets/quickstart--travel-a2ui--chat.a481b6c8.webp)

你会进入一个已录制的示例行程，无需密钥。要与智能体对话，请在应用询问时粘贴来自 [AI Studio](https://aistudio.google.com/apikey) 的免费 Gemini 密钥（它会保留在你的浏览器中），然后尝试 _"Six days in Madrid in April, two of us, around $2,500 all in"_。

### 移动应用

<img
  src="https://github.com/a2ui-project/a2ui/releases/download/docs-assets/quickstart--travel-a2ui--flutter-trip.8afa2402.webp"
  width="224"
  height="485"
  loading="lazy"
  decoding="async"
  alt="手机布局中的 Flutter 客户端，行程面板已打开"
  style="display: block; width: 100%; max-width: 14rem; height: auto; margin-inline: auto;"
/>

粘贴你的密钥，然后尝试 _"A weekend in Lisbon from JFK in May, two of us"_。这里的 Flutter 是为 Web 构建的，采用手机布局；同一份 Dart 代码也可以面向 iOS 和 Android，但本示例未进行相应配置。向两个应用提出同样的问题：相同的消息，由两个渲染器绘制。

## A2UI 的工作原理

按你在屏幕上遇到的顺序，用五个简短的步骤说明：屏幕上的哪些部分是 A2UI，智能体被允许绘制什么，模型如何学会它，什么会传输到客户端，以及由什么来绘制它。如需在一张图中了解全部内容，请参阅[如何将 A2UI 融入此应用](/quickstart/#how-a2ui-fits-into-this-app)。

### 1. 什么是 A2UI，什么是应用代码

屏幕上的内容并非全部都是 A2UI。蓝色部分由智能体组合而成；灰色部分是应用代码，由你（构建者）编写，并且在每一轮中都相同：

![应用中的 A2UI 界面以蓝色轮廓标出（对话中的费用卡片和行程面板），应用代码以灰色轮廓标出（页眉、消息框和回复文本）](https://github.com/a2ui-project/a2ui/releases/download/docs-assets/quickstart--travel-a2ui--a2ui-vs-app.6cf941df.webp)

- **A2UI，由智能体组合：** 对话中的卡片、行程面板（Flutter 中的行程表）以及 Web 客户端的 Home 仪表板。
- **应用代码：** 页眉和标签页、消息框、聊天气泡（模型的话，以纯文本显示）、密钥表单，以及 Catalog 和 Wire 标签页。

每个蓝色区域都是一个**界面**：智能体控制的一块 UI 区域。界面由**组件**（一个 `Text`、一个 `Button`、一个 `FlightOption`）组成，它们显示的值来自该界面的**数据模型**。当用户点击某个航班时，智能体会收到一个**动作**，指明是哪一个航班。

对于你自己的应用，有一条经验法则：如果它在每一轮中都应该看起来一样，就自己把它构建为应用代码；如果它取决于用户刚刚询问的内容，就让智能体来组合它。

### 2. 目录：智能体可以绘制什么

**目录**（`catalogs/a2ui-travel/catalog.json`）列出了智能体可以使用的一切，其中包含两类内容：

- **组件**，以及每个组件接受的属性。A2UI 的**基础目录**提供 `Text`、`Row`、`Column`、`List`、`Button`、`TextField` 等；此应用添加了旅行组件，例如 `FlightOption`、`HotelCard`、`DateRangePicker` 和 `PriceSummary`。一个组件可以包含其他组件，因此一张卡片就是由目录组件组成的小型排列。
- **函数**，在客户端中运行。基础函数用于格式化和检查值（`formatCurrency`、`formatDate`、`pluralize`、`required`）；此应用添加了 `calcNights` 和 `equals`。组件可以显示函数的结果，因此夜数会跟随用户选择的日期变化，无需向智能体发起一轮交互：

  ```text
  "${calcNights(start: ${/trip/startDate}, end: ${/trip/endDate})} nights"
  ```

Web 客户端的 **Catalog** 标签页使用真实渲染器绘制每个组件：

![Catalog 标签页：智能体可以使用的每个组件，由真实渲染器绘制](https://github.com/a2ui-project/a2ui/releases/download/docs-assets/quickstart--travel-a2ui--catalog.f3f5e3ff.webp)

目录同时也是**护栏**。服务器在发送任何内容之前，都会对照目录检查模型写出的每条消息，并且每个客户端都实现了目录中的每个组件和函数，因此智能体只能请求客户端知道如何绘制的内容。工作由模型和你（构建者）分担：

| 模型决定                         | 你（构建者）决定                                   |
| -------------------------------- | -------------------------------------------------- |
| 是否显示卡片                     | 存在哪些组件和函数（目录）                         |
| 使用哪些组件以及布局             | 其中的数据                                         |
| 措辞                             | 每条消息都会对照目录进行检查                       |
| 接下来询问什么                   | 按下操作记录什么                                   |

### 3. 技能：教模型使用 A2UI

**技能**是一个 Markdown 文件，用于教模型针对某个目录编写 A2UI。此应用有两个技能，位于 `skills/express-modular/`：`a2ui-core` 教授记法，`a2ui-travel` 教授此目录。以下是第二个技能中的一条条目：

```text
• FlightOption(airline, departTime,
    arriveTime, origin, destination,
    price, action (static), duration?,
    stops?, flightNumber?, …)
  - Description: A single selectable
    flight itinerary leg. Use one per
    option when presenting a choice
    of flights.
  - airline: Operating carrier,
    e.g. 'Iberia' or 'Delta'.
```

在这里，技能是使用 A2UI 智能体 SDK 的 `SkillGenerator`（`scripts/build_skills.py`）从目录生成的，因此当组件发生变化时，`npm run generate` 会更新教给模型的内容以与之匹配。

### 4. 模型写什么，客户端接收什么

模型按照技能所教的方式写出 **A2UI Express**，这是一种简短的记法。`root` 排在最前面，因此卡片可以在其余内容写完之前就出现：

```text
root = Column([head, list])
head = Text("### Flights to Madrid")
list = List(_template($/flights, fare))
fare = FlightOption($airline,
  $departTime, $arriveTime,
  $origin, $destination, $price,
  Event("select_flight", {id: $id}))
```

在服务器上，**A2UI 智能体 SDK** 会在模型流式输出时读取 Express，将其转换为 **A2UI 消息**，并对照目录检查每条消息。这些消息是 JSON：`createSurface`、`updateComponents`、`updateDataModel` 和 `deleteSurface`。以下是其中一个块转换成的组件列表（已精简为 id 和链接）：每个组件都通过 id 指定其子组件，从 `root` 开始。

```json
[
  {"id": "root", "component": "Column", "children": ["head", "list"]},
  {"id": "head", "component": "Text", "text": "### Flights to Madrid"},
  {"id": "fare", "component": "FlightOption"},
  {
    "id": "list",
    "component": "List",
    "children": {"path": "/flights", "componentId": "fare"}
  }
]
```

在客户端中，来自 A2UI SDK 的 **MessageProcessor** 会应用这些消息：它保存每个界面的组件和数据，填充绑定的值，运行目录函数，并将按下操作作为动作发送回去。React 使用 `@a2ui/web_core` 的（`apps/web/src/surfaces.ts`）；Flutter 使用 `a2ui_core` 的（`apps/flutter/lib/chat.dart`）。

Web 客户端的 **Wire** 标签页并排显示每个界面的两种形式：模型写出的内容和客户端接收到的内容：

![Wire 标签页：模型写出的 Express，旁边是客户端接收到的 A2UI JSON](https://github.com/a2ui-project/a2ui/releases/download/docs-assets/quickstart--travel-a2ui--wire.4515c08f.webp)

Express 是模型编写 A2UI 的一种方式，之所以选择它是因为它简短。A2UI 本身是 JSON。

### 5. 渲染器

**渲染器**使用原生控件实现目录中的组件，并使用 MessageProcessor 应用消息。它不包含任何应用逻辑。

- **在此应用中：** React（`@a2ui/react`、`@a2ui/web_core`）位于 `renderers/react/`，Flutter（`a2ui_flutter`、`a2ui_core`）位于 `renderers/flutter/`。围绕它们的应用是 `apps/web/` 和 `apps/flutter/`。
- **[由 A2UI 项目维护](/concepts/sdks/#renderer-sdk)：** Lit（Web 组件）、Angular、React、Flutter、SwiftUI、Jetpack Compose 和 Markdown。
- **[来自社区](/ecosystem/renderers/)：** UIKit、React Native、Vue、Lynx、终端渲染器等。

服务器从不知道自己在与哪个客户端通信。添加一个平台意味着为同一个目录编写一个渲染器，而无需更改智能体。

## 部署到 Cloud Run

在你自己的 Google Cloud 项目中运行快速入门应用：服务器和两个客户端共用一个 URL。你需要一个已启用结算功能的项目。

<a href="https://shell.cloud.google.com/cloudshell/editor?cloudshell_git_repo=https://github.com/a2ui-project/labs&cloudshell_git_branch=main&cloudshell_workspace=samples/travel-a2ui&cloudshell_tutorial=docs/cloud-shell.md&show=ide%2Cterminal">
  <img
    src="https://www.gstatic.com/cloudssh/images/open-btn.svg"
    alt="Open in Cloud Shell"
    width="270"
    height="54"
    loading="lazy"
    decoding="async"
  />
</a>

Cloud Shell 打开时会显示示例，并在终端旁附有一份简短指南：登录、选择项目，然后运行一个脚本：

```bash
./scripts/deploy.sh
```

该脚本会启用部署所需的服务，允许构建使用这些服务，然后进行构建和部署（首次约需十分钟）并打印 URL。服务上不会存储任何密钥：每位访问者粘贴自己的密钥。在你自己的克隆中，只要 gcloud CLI 已登录，同一个脚本可在任何地方运行；有关它执行的操作，请参阅[部署](https://github.com/a2ui-project/labs/blob/main/samples/travel-a2ui/docs/deploying.md)。

## 继续深入

- [构建你自己的应用](https://github.com/a2ui-project/labs/tree/main/samples/travel-a2ui#build-one-of-your-own)：需要修改哪些内容，才能让这个应用不再围绕旅行主题。
- [A2UI 渲染器](/concepts/sdks/#renderer-sdk)：官方渲染器 SDK 和[社区渲染器](/ecosystem/renderers/)。
- [A2UI 的工作原理](/concepts/overview/)：深入介绍相关概念。
- [A2UI v1.0 规范](/specification/v1.0-a2ui/)。
