# 决策模型快速入门

> 无需 API 密钥即可运行 A2UI Labs 决策模型示例：只需向你的编码智能体发送一条提示词，或手动运行。Card Dealer 可在几分钟内为仅以文本作答的聊天智能体添加卡片；Typeahead 则完整展示用户输入时界面形成过程中涉及的每一项决策。

规范 URL：https://a2ui.org/quickstart/decision-models/

[决策模型](/guides/decision-models/)会在一次处理中回答许多带类型的小问题，每个问题都附带一个概率：这条回复是否需要卡片、需要哪张卡片、每个槽位填入什么值。本快速入门运行两个示例，由这些答案塑造界面，先在不使用 API 密钥的情况下运行，然后在 `gemini-decision-2` 上运行。

在菜单中选择一个示例，然后将提示词粘贴到你的编码智能体中：

- **Card Dealer**（默认，约两分钟）为仅以文本作答的聊天智能体添加卡片，且无需更改其提示词。
- **Typeahead**（完整导览）在用户输入时构建会议卡片，并解释界面所依赖的每一项决策。

如果想手动运行，请从下方的 [Card Dealer](#quick-start-card-dealer) 开始，然后进行 [Typeahead 导览](#full-tour-typeahead)。

将以下提示词之一粘贴到你的编码智能体中：

- **Card Dealer（快速）：** `Follow the steps at https://a2ui.org/quickstart/decision-models/agent/card-dealer.md to run the A2UI decision models quickstart with the Card Dealer sample and explain it to me.`
- **Typeahead（完整导览）：** `Follow the steps at https://a2ui.org/quickstart/decision-models/agent/typeahead.md to run the A2UI decision models quickstart with the Typeahead sample and explain it to me.`

> **注意**
  Card Dealer 和 Typeahead 位于 A2UI Labs 中，路径分别为
  [samples/card-dealer](https://github.com/a2ui-project/labs/tree/main/samples/card-dealer) 和
  [samples/typeahead](https://github.com/a2ui-project/labs/tree/main/samples/typeahead)。它们使用
  PyPI 上的实验性 [`a2ui-agent-experimental`](https://pypi.org/project/a2ui-agent-experimental/)
  Python 包，不适用于生产环境。

## 快速开始：Card Dealer

你需要 **Python 3.11+**、[uv](https://docs.astral.sh/uv/) 和 **Node 22+**。
不需要 API 密钥：没有密钥时，示例会运行在 `RuleStandIn` 上，这是一个带标签的关键词规则替代品，用于代替决策模型。

1. 获取代码并启动示例：

   ```bash
   corepack enable
   git clone https://github.com/a2ui-project/labs
   cd labs/samples/card-dealer
   ./run.sh
   ```

   `corepack enable` 让客户端使用其固定的 Yarn 版本。该脚本会构建客户端并在端口 8010 上启动服务器。请保持其运行。

2. 打开 http://127.0.0.1:8010。没有密钥时，页面会以 **Direct Prose** 模式打开：文本框中的智能体回复、其下方的订单卡片，以及右侧的 **Decision calls** 面板。

3. 阅读该面板。在回复之后，一个批次提出了两个问题：
   `gate:has_structured_content`（回复是否包含记录？）和
   `select:template`（选择哪张卡片？）。两个答案都高于各自的阈值，
   因此出现 `order_details` 卡片。打开 **Extracted fields**：每个值都有一个 `source_span`，即它在回复中来源的词句。

4. 修改回复，观察结果随输入实时更新：
   - _Order ORD-5521 for $64.00 shipped via Parcel Pro and should arrive
     Friday._ 会得到一张包含这些值的订单卡片。
   - _Order ORD-5521 is on its way._ 保持为文本，原因为
     `missing field '/status'`：卡片只能显示回复中提到的内容。
   - 点击 **Linux advice**。门控回答否，因此面板显示
     `Abstained`，回复保持为文本。

该录屏展示了使用 Gemini API 密钥时的相同流程：在 **Live Chat** 中，一个未经修改的 Gemini 聊天智能体进行回答，包含记录的回复下方会出现卡片。

### 在 Gemini Decision 2 上运行 Card Dealer

停止服务器，然后使用 [Gemini API
密钥](https://aistudio.google.com/apikey) 并设置决策模型后启动：

```bash
export GEMINI_API_KEY=...
DECISION_BACKEND=gemini GEMINI_DECISION_MODEL=gemini-decision-2 ./run.sh
```

页面会显示真实模型名称以替代替代品，面板会显示真实延迟，并且 **Live Chat** 会开启。聊天智能体的系统提示词会显示在页面上，其中没有任何 UI 或 JSON 指令。试试 _"Where is my order
ORD-8492?"_，然后试试 _"How should I debug high CPU on Linux?"_。

## 完整导览：Typeahead

Card Dealer 委托两项决策：是否显示卡片，以及显示哪一张卡片。
Typeahead 在用户输入时逐项委托布局决策，
并在会议卡片旁显示它提出的每一个问题：门控、模板、每个槽位、可选部分，以及对用户输入内容的检查，
当没有模板匹配时，还会使用 Express 回退方案。运行它，然后打开它阅读每一课：每一课都从屏幕上的某个内容开始。

### 运行 Typeahead

你需要 **Python 3.12+**、[uv](https://docs.astral.sh/uv/) 以及带 npm 的 **Node 22+**。
不需要 API 密钥：没有密钥时，示例会运行在
`RuleStandIn` 上，这是一个带标签的关键词规则替身，用于替代决策模型。

1. 如果 Card Dealer 仍在 8010 端口运行，请先停止它，然后获取代码
   并启动 Typeahead（如果你已经在上方克隆了 `labs`，请跳过 `git clone`）：

   ```bash
   git clone https://github.com/a2ui-project/labs
   cd labs/samples/typeahead
   ./run.sh --no-extract
   ```

   该脚本会安装服务器、构建客户端，并在 8010 端口启动服务器。让它保持运行。`--no-extract` 会用正则表达式从你输入的内容中查找值。直接运行 `./run.sh` 则会改用一个小型本地模型来完成这件事，并在首次运行时下载 PyTorch 和一个模型检查点。

2. 打开 http://127.0.0.1:8010。请求框位于顶部，卡片出现在左侧，右侧的 **Decision calls** 面板会列出每一个问题、其答案及其概率。

按顺序将下面的每个输入键入请求框。**Play example** 会为你输入会议句子和两份议程；最后两个输入（行李费和晚餐账单）请手动输入。

### 门控：这需要界面吗？

输入 `Sched`。面板会显示一批 21 个问题。`gate:needs_ui` 回答否，`route:template` 回答 `none`，因此页面显示纯文本就足够了。现在输入 `Schedule a meeting`：门控回答是，`route:template` 选择 `meeting` 模板，随后出现一张空的会议卡片。

这一批问题来自 `DecisionCascadeRouter`，它在
[`server/pipeline.py`](https://github.com/a2ui-project/labs/blob/main/samples/typeahead/server/pipeline.py)
中使用示例的模板以及 `CascadeConfig` 中的阈值创建。它会在调用任何 LLM 之前做出前两项决策：是否显示界面，以及使用哪些组件。参见[使用 DecisionCascadeRouter 路由轮次](/guides/decision-models/#route-turns-with-decisioncascaderouter)。

### 绑定：每个值放到哪里？

补全句子：
`Schedule a meeting with Priya Tuesday at 3pm for 30 min on video`。卡片会随着你的输入逐步填充，面板会显示 **router skipped** 以及 6 个问题：一旦模板锁定，后续按键会直接进入各个槽位。每个 **Binding** 行（例如 `bind:…:MeetingCard:who` 回答 `Priya`）都是决策模型在为某个槽位选择值。

绑定器是 `ToolPointerBinder`，同样位于 `server/pipeline.py`。卡片是一个名为 `MeetingCard` 的服务器端 `@macro`，定义在
[`server/surfaces.py`](https://github.com/a2ui-project/labs/blob/main/samples/typeahead/server/surfaces.py)，
绑定器负责填充它的参数。LLM 不会编写卡片或其值。

### 门控部分：哪些可选部分会显示？

查看卡片上的 **Video** 行和面板中的 **Gated part** 行。
`gate:video_row` 回答是，因为你输入了 _on video_。当你输入 `Schedule a meeting` 时，同一个问题回答否，该行被隐藏。

求值器是 `GatedTemplateEvaluator`。模板是在 `server/surfaces.py` 中构建的 `GatedTemplateSpec`，它将视频行标记为可选，并由一个问题决定是否显示。布局的其余部分由模板固定，因此不会偏离你的设计。

### 对用户输入内容的检查

在卡片的 **Agenda** 字段中输入 `Team offsite ideas`。该字段会提示 Priya 本周只接受发布主题，**Send invite** 保持禁用，面板显示 `predicate:agenda_on_topic` 回答否。现在输入 `Launch checklist review`：检查通过，**Send invite** 变为可用。

该字段的检查会调用服务器上的一个函数，该函数使用
`build_predicate_agent_functions` 构建。关于议程的问题只存在于
`server/surfaces.py` 中。浏览器发送文本并收到是或否，因此用户无法查看或更改规则。参见[使用决策谓词检查表单输入](/guides/decision-models/#check-form-input-with-a-decision-predicate)。

### 当不需要界面，或没有模板匹配时

输入 `What is the baggage fee?`。门控回答否，卡片被移除：
像这样的问题需要一句话，而不是一个界面。

然后输入 `Split the dinner bill with Sam`。门控回答是，但没有模板匹配。`prune:*` 问题在 Basic 目录的 18 个组件中保留了 8 个。如果配置了 Gemini API 密钥，短暂停顿后，LLM 会使用这 8 个组件在 [A2UI Express](/concepts/inference-formats/) 中编写这个界面。如果没有密钥，页面会提示回退方案需要密钥。

### 概率与阈值

面板中的每个答案都有一个概率，**threshold 0.70** 标签显示它必须达到的门槛。低于该门槛时，示例会走安全路径：不显示卡片、隐藏某一行或使用 Express 回退方案。设置 `DECISION_THRESHOLD` 可以更改它。页眉会统计 LLM 调用次数：只要模板匹配，它就保持为 0。

### 在 Gemini Decision 2 上运行 Typeahead

停止服务器，然后使用 [Gemini API 密钥](https://aistudio.google.com/apikey)并设置决策模型后启动它：

```bash
export GEMINI_API_KEY=...
DECISION_BACKEND=gemini GEMINI_DECISION_MODEL=gemini-decision-2 ./run.sh --no-extract
```

页面会显示真实模型的名称以替代替身，面板会显示其概率以及每一批的延迟。再次输入这些输入，或点击 **Play example** 输入会议句子和议程，观察卡片如何跟上输入节奏。
`Split the dinner bill with Sam` 现在会通过 Express 回退方案获得一个界面。

## 后续步骤

- [如何使用决策模型与 A2UI](/guides/decision-models/) 介绍了每种策略，并提供了适用于你自己的智能体的设置代码。
- [运行示例](/guides/decision-models/#run-the-samples) 逐步说明了每个录制内容所展示的内容。
