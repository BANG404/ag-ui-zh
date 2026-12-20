# 如何将决策模型与 A2UI 配合使用

> 使用实验性的 a2ui-agent-experimental 包，将 LLM 在编写界面时所做的布局决策逐个或全部委托给决策模型。

规范 URL：https://a2ui.org/guides/decision-models/

当 LLM 编写一个界面时，它会在过程中做出五个决策：是否显示界面、使用哪些组件、如何布局、包含哪些可选组件，以及哪个值放入哪个槽位。这五个决策都发生在同一次生成中，因此你无法对其中任何一个进行计时、测试或替换。

[决策模型](/concepts/glossary/#decision-model)在一次简短的调用中回答一批类型化问题（是或否、选一个、给这个打分），并为每个答案返回一个概率。[`a2ui-agent-experimental`](https://pypi.org/project/a2ui-agent-experimental/) 包将这五个决策中的每一个都转化为这样一个问题，因此你可以将其中任何一个委托给决策模型，而将其余的留给 LLM。

> **注意**
  `a2ui-agent-experimental` 中的所有内容都可能在任何版本中更改或被移除。它是一个 Python
  包；TypeScript 和 Dart 智能体 SDK 尚不支持决策模型。`DecisionFormat`、
  `ToolPointerBinder`、`GatedTemplateEvaluator` 和 `ProseSurfaceUpgrader` 仅接受 v1.0 组件目录，
  对更早的版本会抛出错误，而谓词智能体函数回答 v1.0
  `callAgentFunction` 调用。`DecisionCascadeRouter` 还接受 v0.9 和 v0.9.1 组件目录。该包生成的 A2UI
  消息是标准消息，因此渲染器无需更改。

## 你可以委托的决策

每个策略都是可选的，但它们可以组合：可以单独委托一个决策，也可以组合多个，每增加一个策略就从 LLM 那里多拿走一个决策。每个策略在包中都有自己的类。当决策模型没有把握时，该轮次可以回退到 Express，即 LLM 像没有决策模型时那样编写布局。

| 决策            | 问题                         | SDK 类                                  | 变化                                                                                                                                                          |
| :------------------ | :----------------------------------- | :----------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 界面面决策    | 这一轮次是否需要界面？ | `DecisionCascadeRouter`                    | 在纯文本轮次中不创建界面面，组件目录也不会进入提示词。                                                                                    |
| 组件选择 | 它需要哪些组件？       | `DecisionCascadeRouter`                    | 更小的[组件目录](/concepts/catalogs/)进入提示词。                                                                                                   |
| 模板选择  | 界面如何布局？          | `DecisionCascadeRouter` 和你的模板 | 选择你注册的模板，而不是 LLM 自行发明的布局。                                                                                            |
| 可选组件 | 出现哪些可选组件？    | `GatedTemplateEvaluator`                   | 模板中标记为 `a2ui_gate` 或 `a2ui_variant` 的组件被保留或移除。                                                                                    |
| 数据绑定        | 哪个值放入哪个槽位？      | `ToolPointerBinder`                        | 每个槽位获得一个指向[数据模型](/concepts/data-binding/)的路径。LLM 不再重新键入任何值。                                                                 |
| 组合            | 全部五个                             | `DecisionCascadeRouter` + `DecisionFormat` | 路由器在调用 LLM 之前做出决策 1 和 2。`DecisionFormat` 根据 LLM 编写的一个不含组件的小型 JSON 块做出决策 3 到 5。 |

在每种设置中，界面的内容（数据、标签和操作）都留给 LLM。使用[宏](/guides/macros/)时，LLM 可以只编写参数（例如订单 ID），由你的服务端代码获取数据并填充组件。

下图展示了 LLM 为“Where is my order A-1042?”编写的 [Express](/concepts/inference-formats/) 块，每个 token 都标有它背后的决策。逐步浏览以一次叠加一个策略：之前的步骤保持勾选，每一步新增的策略以绿色显示。该顺序仅用于演示，因此你也可以单独选择任何决策。图下方的面板说明了变化内容以及由哪个类完成。

```mermaid
flowchart LR
  llm(["LLM writes the screen"]) --> msgs["Standard A2UI v1.0 messages"]
  subgraph five["Five decisions inside that generation, each optional"]
    gate["Surface decision: gate:needs_ui"]
    prune["Component selection: prune:*"]
    template["Template selection: route:template"]
    parts["Optional components: gate:component"]
    bind["Data binding: bind:target:slot"]
  end
  llm --- five
  router(["DecisionCascadeRouter"]) -.->|"any of"| gate & prune & template
  gte(["GatedTemplateEvaluator"]) -.-> parts
  tpb(["ToolPointerBinder"]) -.-> bind
  df(["DecisionFormat: after the LLM replies, one path per turn"]) -.-> template & parts & bind
  all(["All five: DecisionCascadeRouter before the LLM for gate:needs_ui and prune:*, plus DecisionFormat after it"]) -.-> router & df
```



图中每一步的含义：

- **仅 Express：** LLM 读取全部 18 个 Basic 组件目录组件并编写整个 Express 块。所有五个决策都在这一次生成中做出。
- **+ 界面面决策：** `DecisionCascadeRouter` 首先询问 `gate:needs_ui`。如果该轮次不需要界面，LLM 以文本回答，且从不读取组件目录。
- **+ 组件选择：** 路由器还为每个组件询问一个 `prune:*` 问题，因此 LLM 只读取此请求所需的组件（此处为 18 个中的 4 个）。
- **+ 模板选择：** 注册模板后，路由器还会询问 `route:template`。所选模板固定了布局，因此 LLM 不再排列组件。
- **+ 可选组件：** `GatedTemplateEvaluator` 为模板的每个可选组件（例如“Running late”行）询问一个是或否的问题。
- **+ 数据绑定：** `ToolPointerBinder` 决定工具结果的哪个字段填充每个槽位，因此 LLM 不再重新键入这些值。
- **`DecisionCascadeRouter` + `DecisionFormat`：** 路由器在调用 LLM 之前询问 `gate:needs_ui` 和 `prune:*` 问题。将你的模板传给它，以便它能区分适合模板的轮次和其他轮次。不需要界面的轮次得到文本回答，没有模板适合的轮次进入 Express，仅使用它需要的组件，或者在剪枝无法缩小时使用完整组件目录。在其他轮次中，LLM 只编写一个包含内容的 `DecisionBlock`，由 `DecisionFormat` 选择模板、其可选组件和绑定。

这些步骤按顺序添加策略只是为了展示全貌。在每一步中，决策模型没有把握的轮次都可以回退到 Express。## 组合你需要的策略

从你所在的情况出发，为每个适用的行添加一个策略。这些策略在一轮对话的不同时刻运行。

| 你的情况                                                                                | 策略                                                                                                                       | 运行时机                                                  |
| :-------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------ |
| LLM 编写界面，你希望它跳过不需要界面的轮次或读取更少的组件 | [`DecisionCascadeRouter`](#route-turns-with-decisioncascaderouter)                                                             | 在调用 LLM 之前                                      |
| 你有希望复用而不是每轮重写的界面布局                        | [`DecisionFormat`](#reuse-your-screen-layouts-with-decisionformat)（决策 3 到 5；为 1 和 2 添加 `DecisionCascadeRouter`） | 在 LLM 回复之后，代替 LLM 编写布局 |
| 你的智能体只用纯文本回答，你希望在回复旁边添加卡片                 | [`ProseSurfaceUpgrader`](#add-cards-to-a-plain-text-agent-with-prosesurfaceupgrader)                                           | 在智能体的纯文本回复之后                            |
| 表单需要一项需要判断的检查，例如“这个议程是关于发布会的吗？”          | [决策谓词](#check-form-input-with-a-decision-predicate)                                                            | 在界面显示之后，当用户编辑字段时        |
| 以上都不是：你想提出自己的问题                                             | [`ask()`](#connect-your-decision-model)                                                                                        | 每当你的代码调用它时                                   |

决策模型只在你事先描述的模板、卡片、字段和问题之间进行选择，而这些描述就是决策模型读取的全部内容，因此请像编写组件目录一样仔细地编写它们。对于需要模板未覆盖的界面的开放式请求，请保留 Express，或保留 Express 回退。

下面的序列将每个策略放在一轮对话中。每个 `opt` 块都是可选的：一轮对话只运行你添加的策略。



```mermaid
sequenceDiagram
    participant User
    participant Agent as Agent server
    participant Model as Decision model
    participant LLM
    participant Renderer
    User->>Agent: Request
    opt DecisionCascadeRouter
        Agent->>Model: Needs a screen? Which template? Which components?
        Model-->>Agent: Tier and the catalogs to prompt with
    end
    Agent->>LLM: Prompt
    LLM-->>Agent: Reply: text, Express or a DecisionBlock
    opt DecisionFormat, when the reply is a DecisionBlock
        Agent->>Model: Which template? Which optional components? Which value in each slot?
        Model-->>Agent: Answers with probabilities
    end
    opt ProseSurfaceUpgrader, when the reply is plain text
        Agent->>Model: Does the reply hold a record? Which card fits?
        Model-->>Agent: A card, or abstain
    end
    Agent->>Renderer: Text and A2UI messages
    opt Decision predicate, when the user edits a field
        User->>Renderer: Types a value
        Renderer->>Agent: callAgentFunction with the value
        Agent->>Model: One yes-or-no question
        Model-->>Agent: P(yes)
        Agent-->>Renderer: agentFunctionResponse: true, false or an error
    end
```



## 安装包

#### Python



```bash
pip install a2ui-agent-experimental
```



该包仅依赖 `a2ui-core` 和 `a2ui-agent-sdk`。其入口点在使用时会发出 `UserWarning`。设置 `A2UI_SUPPRESS_EXPERIMENTAL_FEATURE_WARNINGS=1` 可使其静默。

#### TypeScript

决策模型在 TypeScript Agent SDK 中尚不可用。`a2ui-agent-experimental` 包仅支持 Python。

#### Dart

决策模型在 Dart Agent SDK 中尚不可用。`a2ui-agent-experimental` 包仅支持 Python。

## 连接你的决策模型

每个策略都需要一个决策模型：它接收一批问题，并为每个可能的答案返回一个概率。本页的示例在模拟决策模型上离线运行。要使用真实模型，你需要编写一个小函数，将每批问题发送到你的决策模型服务。下面展示了这两种方式，每种方式都在一次调用中提出两个问题。

#### Python

`ask()` 发送一批问题，并为每个问题返回一个答案。`MockDecisionModel` 基于关键词启发式回答，这足以连接你的代码和测试：



```python
import asyncio

from a2ui.experimental.decision import MockDecisionModel, ask, choice, yes_no

async def main() -> None:
    answers = await ask(
        MockDecisionModel(),
        "Where is my order A-1042?",
        needs_screen=yes_no("Does this request need a screen?"),
        card=choice(
            "Which card fits the request?",
            ["order_details", "flight_status", "refund_form"],
        ),
    )
    print("needs_screen:", round(answers["needs_screen"].yes, 2))
    print("card:", answers["card"].top())

asyncio.run(main())
```





```text title="Output"
needs_screen: 0.5
card: ('order_details', 0.9482491478153083)
```



模拟模型对是非问题没有意见，因此它报告 0.5。

真实的决策模型是任何接受 `DecisionBatch` 并为每个问题返回一个 `DecisionAnswer` 的异步可调用对象。该包不附带网络客户端，因此你需要编写对模型服务的调用。对于每个问题，发送其 `prompt` 和 `candidates()`（对于是非问题是 `yes` 和 `no`，对于选择题是选项加上 `none`），然后用 `answer_from_distribution()` 包装你得到的概率，它会针对每种问题类型对概率进行归一化：



```python
import asyncio
from collections.abc import Sequence

from a2ui.experimental.decision import (
    DecisionAnswer,
    DecisionBatch,
    DecisionDistribution,
    answer_from_distribution,
    ask,
    choice,
    yes_no,
)

async def score_candidates(
    request: str | None, prompt: str, candidates: Sequence[str]
) -> dict[str, float]:
    # Replace this with a call to your decision model service.
    return {candidate: 1 / len(candidates) for candidate in candidates}

async def my_decision_model(batch: DecisionBatch) -> list[DecisionAnswer]:
    scores = await asyncio.gather(
        *(score_candidates(batch.state, q.prompt, q.candidates()) for q in batch.questions)
    )
    return [
        answer_from_distribution(question, DecisionDistribution(probabilities))
        for question, probabilities in zip(batch.questions, scores)
    ]

async def main() -> None:
    answers = await ask(
        my_decision_model,
        "Where is my order A-1042?",
        needs_screen=yes_no("Does this request need a screen?"),
        card=choice("Which card fits the request?", ["order_details", "refund_form"]),
    )
    print("needs_screen:", answers["needs_screen"].yes)
    print("card:", answers["card"].top())

asyncio.run(main())
```





```text title="Output"
needs_screen: 0.5
card: ('order_details', 0.3333333333333333)
```



替代评分器将概率平均分配，因此选择题给 `order_details`、`refund_form` 和 `none` 各三分之一。在本页任何传递 `MockDecisionModel()` 的地方传递 `my_decision_model`。如果你的服务可以在一个请求中回答整批问题，请在一个请求中发送整批问题，而不是每个问题一个请求。

A2UI 仓库在 [`tools/decision_adapters`](https://github.com/a2ui-project/a2ui/tree/main/tools/decision_adapters) 中为 Google 的 Gemini Decisions API 和 TypeSafe 的 [Jev](https://docs.typesafe.ai/) 提供了 HTTP 适配器。它是一个供示例和评估使用的内部包，未发布到 PyPI，但它展示了每个服务的完整适配器。Gemini 适配器从参数或从 `GEMINI_DECISION_MODEL` 获取模型 ID，例如 `gemini-decision-2`。

适配器使用为单个模型拟合的校准配置文件来缩放每个概率，该配置文件以后端和模型 ID 为键，例如 `gemini/gemini-decision-2`。为一个模型调整的阈值不能沿用到另一个模型，因此当你更换模型时，请对照你自己流量中带标签的轮次检查 `gate_threshold`、`min_template_confidence` 和 `DecisionFormatConfig` 阈值。

#### TypeScript

决策模型在 TypeScript Agent SDK 中尚不可用。`a2ui-agent-experimental` 包仅支持 Python。

#### Dart

决策模型在 Dart Agent SDK 中尚不可用。`a2ui-agent-experimental` 包仅支持 Python。

## 使用 DecisionCascadeRouter 路由轮次

路由器在 LLM 之前运行，并询问一批问题：这一轮是否需要界面、哪个层级适合它、哪个已注册模板适合它（当你注册模板时），以及它需要哪些组件。它返回层级和用于提示的组件目录。LLM 仍然在 Express 中编写界面，但需要读取的内容更少。在纯文本轮次中，它完全不读取组件目录。如果没有模板是可信的匹配，路由器会返回一个组件目录层级，这样 LLM 就会像没有决策模型时那样编写布局。

#### Python



```python
import asyncio

from a2ui.core.basic_catalog import BasicCatalog
from a2ui.experimental.decision import MockDecisionModel
from a2ui.experimental.decision.cascade import DecisionCascadeRouter

async def main() -> None:
    model = MockDecisionModel()
    router = DecisionCascadeRouter(model)
    decision = await router.route(
        "Show a form to edit my shipping address", [BasicCatalog("v1.0")]
    )
    print(decision.tier.value, len(model.batches[-1].questions))

asyncio.run(main())
```





```text title="Output"
pruned_catalog 20
```



对于 Basic 组件目录，这一批有 20 个问题（`gate:needs_ui`、`route:tier` 和 18 个 `prune:*` 问题；此示例未注册模板，因此没有 `route:template` 问题），并在一次调用中发出。- `decision.tier` 是 `text_only`、`template`、`pruned_catalog`、`full_catalog` 或 `sandbox_app` 之一，而 `decision.catalogs` 保存用于提示的组件目录。
- 如果没有模板达到 `template_min_confidence`（默认为 0.70），路由器会返回排名次高的组件目录层级。
- 当一轮对话有截止时间时（例如语音会话），将 `latency_budget_ms` 传递给 `route()`。
- 要跳过剪枝（例如组件目录较小时），将 `config=CascadeConfig(max_questions=...)` 设置为低于批大小。路由器会省略 `prune:*` 问题，并返回 `full_catalog` 而不是 `pruned_catalog`。

#### TypeScript

决策模型在 TypeScript 智能体 SDK 中尚不可用。`a2ui-agent-experimental` 包仅支持 Python。

#### Dart

决策模型在 Dart 智能体 SDK 中尚不可用。`a2ui-agent-experimental` 包仅支持 Python。

## 使用 DecisionFormat 复用屏幕布局

`DecisionFormat` 是一种[推理格式](/concepts/inference-formats/)。在其下，LLM 不再编写组件。它编写一个小的 JSON 块，即 `DecisionBlock`，其中包含要显示的内容以及用户可以执行的操作。然后，决策模型选择一个模板，决定其可选组件并绑定值。教 LLM 编写该块的提示规则不包含组件目录模式，因此无论你有多少组件，提示的大小都保持不变。

它做出 3 到 5 项决策：模板选择、可选组件和数据绑定。它将前两项留给 `DecisionCascadeRouter`。默认情况下，它不提出任何 `prune:*` 问题，因为 LLM 不读取组件目录，而模板会带来其组件；它也不做界面面决策，因为 LLM 已经选择编写一个块。要委托全部五项决策，请在 LLM 之前使用你的模板（例如 `templates=BASIC_CATALOG_PRESET.templates`）调用 `DecisionCascadeRouter`：在路由到 `CascadeTier.TEXT_ONLY` 的轮次中省略 `DecisionFormat` 提示，在 `CascadeTier.TEMPLATE` 上使用 `DecisionFormat`，并为 LLM 提供 `RouteDecision.catalogs`，在 `CascadeTier.PRUNED_CATALOG` 上使用 Express，以及 `CascadeTier.FULL_CATALOG`。每一轮走一条路径，详见[当决策模型不确定时](#when-the-decision-model-is-not-sure)。

#### Python



```python
import asyncio

from a2ui.agent import A2uiPart, TextPart, to_message_dicts
from a2ui.core.basic_catalog import BasicCatalog
from a2ui.experimental.decision import MockDecisionModel
from a2ui.experimental.decision.format import DecisionFormat
from a2ui.experimental.decision.presets import BASIC_CATALOG_PRESET

# What the LLM writes under DecisionFormat.
LLM_REPLY = """Here is your order.
<a2ui>
{
  "surfaceId": "order",
  "intent": "Show the status of one order and let the user track it.",
  "title": "Order A-1042",
  "payload": {"order": {"id": "A-1042", "status": "Delayed", "eta": "Dec 14"}},
  "actions": {"track": "Track package"}
}
</a2ui>"""

async def main() -> None:
    # Scripted answers stand in for a confident decision model.
    # Replace the mock with your decision model.
    model = MockDecisionModel(
        scripted_answers={
            "route:tier": ("template", 0.9),
            "route:template": ("detail", 0.9),
            "fit:preset_sufficient": 0.9,
        }
    )
    fmt = DecisionFormat(
        [BasicCatalog("v1.0")],
        model,
        presets=[BASIC_CATALOG_PRESET],
    )
    system_prompt = fmt.prompt_generator.generate()  # Add this to your LLM call.
    parts = await fmt.create_parser().parse_response_async(LLM_REPLY)
    for part in parts:
        if isinstance(part, TextPart):
            print("text:", part.text.strip())
        elif isinstance(part, A2uiPart):
            for message in to_message_dicts(part.a2ui):
                print("message:", next(k for k in message if k != "version"))

asyncio.run(main())
```





```text title="Output"
text: Here is your order.
message: createSurface
message: updateComponents
message: updateDataModel
```



脚本化答案以高于所有阈值的置信度选择 `detail` 模板，因此该块进行两次决策调用，并渲染该模板而不会回退。使用非脚本化答案时，模拟器对任何模板都不确定，该轮会走[当决策模型不确定时](#when-the-decision-model-is-not-sure)中描述的其他路径之一。

- `BASIC_CATALOG_PRESET` 为[基础组件目录](/specification/v1.0-basic-catalog-implementation-guide/)提供布局。对于你自己的组件目录，请传入你自己的 `presets`、`templates` 或 `macros`。如果都不提供，`DecisionFormat` 会将载荷直接绑定到组件目录组件上。
- `default_cascade_config()` 设置 `max_questions=2` 和 `needs_ui_threshold=0.0`。在 `DecisionFormatConfig` 中传入你自己的 `cascade_config`，以剪枝传递给 `fallback_fn` 的组件目录。
- `SynthesisResult.tier` 报告一轮走了哪条路径。在 `DecisionFormatConfig` 中使用 `enable_direct_catalog_binding`、`enable_cache` 和 `fallback_to_express` 关闭路径，并在那里设置阈值。
- 对于 Express 回退，该块携带一个 `fallbackDsl` 字段（由于 `fallback_to_express` 默认开启而编译），或者你传入 `fallback_fn`。默认提示规则不会要求 LLM 提供 `fallbackDsl`，因此如果你想要该路径，请将其添加到你的提示中。如果两者都没有，决策模型不确定其模板的轮次仍会渲染最接近的模板并设置 `SynthesisResult.degraded`。如果没有任何路径产生界面面，解析会引发 `A2uiCompilationError`。

> **注意**
  `A2uiRequestProcessor.parse_response()` 会同步调用解析器，这会在正在运行的事件循环（如 ADK、A2A 或 FastAPI）中引发
  `RuntimeError`。在这些情况下，请从 `fmt.create_parser()` 获取解析器，并如上所示等待 `parse_response_async()`。

#### TypeScript

决策模型在 TypeScript 智能体 SDK 中尚不可用。`a2ui-agent-experimental` 包仅支持 Python。

#### Dart

决策模型在 Dart 智能体 SDK 中尚不可用。`a2ui-agent-experimental` 包仅支持 Python。

### 当决策模型不确定时

对于每个 `DecisionBlock`，`DecisionFormat` 走一条路径，并最多进行两次决策调用：

1. 设置 `delete` 的块会移除界面面，无需决策调用。
2. 如果载荷与此界面面上上一轮的形状相同，且该轮是置信的模板匹配，则复用缓存的布局：只发送 `updateDataModel`，无需决策调用。
3. 在注册了预设或模板的情况下，调用 1 路由该轮：哪个模板合适，以及它是否覆盖该请求。然后：
   - **模板合适：** 调用 2 回答其可选组件和槽位绑定。
   - **请求需要预设未覆盖的组件：** 调用 2 将载荷直接绑定到组件目录组件上。
   - **没有模板是置信匹配：** 该轮回退（步骤 5）。如果你未配置回退，调用 2 仍会填充最接近的模板，结果被标记为降级。
4. 没有预设或模板时，一次决策调用将载荷直接绑定到组件目录组件上。如果失败，该轮回退。
5. 回退会编译该块的 `fallbackDsl` Express 片段（如果有），否则调用你提供的回退生成器（通常是 LLM）。如果两者都没有，则不会产生界面面，调用会引发错误。



```mermaid
flowchart TD
    block["DecisionBlock from the LLM"] --> del{"delete set?"}
    del -- yes --> D["deleteSurface<br/>no decision call"]
    del -- no --> cache{"Same payload shape as the last<br/>confident template turn?"}
    cache -- yes --> C["cached: updateDataModel only<br/>no decision call"]
    cache -- no --> reg{"Presets or templates<br/>registered?"}
    reg -- yes --> c1["Call 1: route the turn<br/>and pick a template"]
    c1 -- "a template fits" --> c2["Call 2: optional components<br/>and slot bindings"]
    c2 --> T["template"]
    c1 -- "needs components<br/>no preset covers" --> bind
    c1 -- "not a confident match" --> fb{"Fallback<br/>configured?"}
    fb -- no --> deg["Call 2 on the closest template<br/>template, marked degraded"]
    fb -- yes --> fall
    reg -- no --> bind["Bind the payload onto<br/>catalog components<br/>(one decision call)"]
    bind -- bound --> DB["direct_binding"]
    bind -- failed --> fall{"Fallback"}
    fall -- "block has fallbackDsl" --> X["fallback_dsl:<br/>Express compiles the snippet"]
    fall -- "fallback generator" --> F["fallback_full_catalog or<br/>fallback_pruned_catalog"]
    fall -- neither --> E["Error: no surface"]
```



每个答案都携带一个概率，每个步骤都有一个阈值。结果报告运行了哪条路径：

| 路径                                               | 运行了什么                                                                                        | 消息                                               |
| :------------------------------------------------- | :---------------------------------------------------------------------------------------------- | :----------------------------------------------------- |
| `template`                                         | 选择并绑定了一个预设或模板。当不是置信匹配时标记为降级。 | `createSurface`, `updateComponents`, `updateDataModel` |
| `direct_binding`                                   | 载荷被直接绑定到组件目录组件上。                                         | `createSurface`, `updateComponents`, `updateDataModel` |
| `cached`                                           | 载荷与上一次置信轮次的形状相同，因此只发送了数据。           | `updateDataModel`                                      || `fallback_dsl`                                     | 该块的 `fallbackDsl` Express 片段已编译。                                         | `createSurface`，组件内联             |
| `fallback_full_catalog`, `fallback_pruned_catalog` | 你的回退生成器编写了屏幕，通常通过调用 LLM。                           | 你的生成器返回的任何内容                        |
| `delete`                                           | 该块移除了界面面。                                                                  | `deleteSurface`                                        |

回退的一轮与 Express 轮次的成本相同。决策路径不必覆盖每个请求才值得添加。

## 使用 ProseSurfaceUpgrader 为纯文本智能体添加卡片

升级器在仅编写纯文本的智能体回复后运行，因此智能体的提示词不会改变。一次决策调用提出两个问题：回复是否包含具体的记录值（`gate:has_structured_content`），以及哪个已注册的卡片模板合适（`select:template`）？然后提取器从回复中复制模板所需的每个字段。如果任何检查失败，升级器弃权，用户只看到文本。它从不编造值：每个必需字段都必须出现在回复中。

该图显示了三种结果。概率是示意性的；原因是该包返回的原因。



```mermaid
flowchart LR
  reply(["LLM reply in plain text"]) --> batch
  subgraph batch["One DecisionBatch"]
    g["gate:has_structured_content >= gate_threshold"] --> s["select:template >= min_template_confidence"]
  end
  s --> ex["FieldExtractor fills each TypedFieldSpec"]
  ex -->|"all required fields grounded"| card["ProseUpgradeResult.messages: a companion surface"]
  g -->|"below threshold"| none["abstained=True, prose only"]
  s -->|"none or low confidence"| none
  ex -->|"missing, truncated or ungrounded"| none
```



图中每种结果的含义：

- **创建了界面面：** 两个问题都通过，模板为 `order_details`。提取器在回复中找到 `/orderId`、`/status` 和 `/estimatedDelivery`。结果包含 `createSurface` 和 `updateDataModel` 消息，用户在文本下方看到一张卡片。
- **在门控处弃权：** 回复是一般性指导，没有记录值。门控答案低于阈值，因此升级器以原因 `structured-content gate 0.040 below gate_threshold 0.500` 弃权。提取器从不运行。
- **因缺少字段而弃权：** 两个问题都通过，但回复从未给出模板所需的订单号。升级器以 `missing field '/orderId'` 弃权。

#### Python

为每张卡片注册一个 `ProseTemplateSpec`：一个 Express 界面面，加上它显示的每个值对应的一个 `TypedFieldSpec`。然后将每个回复传递给 `upgrade()`：



```python
import asyncio

from a2ui.agent import to_message_dicts
from a2ui.core.basic_catalog import BasicCatalog
from a2ui.experimental.decision import ExpressSurfaceSpec, MockDecisionModel
from a2ui.experimental.decision.prose import (
    DeterministicMockExtractor,
    FieldType,
    ProseSurfaceUpgrader,
    ProseTemplateSpec,
    TypedFieldSpec,
)

ORDER_CARD = ProseTemplateSpec(
    id="order_details",
    description="The status of one order: its number, status and delivery date.",
    surface=ExpressSurfaceSpec(
        id="order_details",
        description="Order status card",
        dsl="root = Card(Column([Text($/orderId), Text($/status), Text($/estimatedDelivery)]))",
    ),
    fields=(
        TypedFieldSpec("/orderId", FieldType.TEXT, "The order number"),
        TypedFieldSpec("/status", FieldType.TEXT, "The order status"),
        TypedFieldSpec("/estimatedDelivery", FieldType.TEXT, "The delivery date"),
    ),
)

async def main() -> None:
    upgrader = ProseSurfaceUpgrader(
        # Replace both mocks with your decision model and field extractor.
        MockDecisionModel(
            scripted_answers={
                "gate:has_structured_content": 0.93,
                "select:template": ("order_details", 0.88),
            }
        ),
        DeterministicMockExtractor(
            {"/orderId": "A-1042", "/status": "shipped", "/estimatedDelivery": "Dec 14"}
        ),
        transport_catalogs=[BasicCatalog("v1.0")],
        templates=[ORDER_CARD],
    )
    # The plain-text reply your agent already sends.
    reply = "Your order A-1042 shipped on Dec 9 and should arrive on Dec 14."
    result = await upgrader.upgrade(reply, surface_id="order")
    print("abstained:", result.abstained)
    print("template:", result.template_id)
    print("data:", dict(result.extracted_data))
    for message in to_message_dicts(result.messages):
        print("message:", next(k for k in message if k != "version"))

asyncio.run(main())
```





```text title="Output"
abstained: False
template: order_details
data: {'orderId': 'A-1042', 'status': 'shipped', 'estimatedDelivery': 'Dec 14'}
message: createSurface
message: updateDataModel
```



- 将 `result.messages` 与文本回复一起发送给渲染器。当 `result.abstained` 为 true 时，`result.reason` 说明是哪个检查阻止了它，并且没有消息。
- 对于真实的提取器，`StructuredOutputExtractor` 包装任何异步结构化输出调用 `(prompt, response_schema, timeout_seconds) -> dict`，因此你可以使用已有的 LLM 客户端。
- `gate_threshold`（0.5）和 `min_template_confidence`（0.65）是构造函数参数。`ExtractionThresholds` 设置每个字段必须有多自信和有依据。

#### TypeScript

TypeScript Agent SDK 中尚不可用决策模型。`a2ui-agent-experimental` 包仅支持 Python。

#### Dart

Dart Agent SDK 中尚不可用决策模型。`a2ui-agent-experimental` 包仅支持 Python。

在 [Card Dealer 示例](#card-dealer-add-cards-to-a-plain-text-agent)中查看其运行。

## 使用决策谓词检查表单输入

某些表单检查需要判断，例如“这个会议议程是关于产品发布的吗？”决策谓词在智能体上回答这样一个是或否问题。组件声明一个[检查](/concepts/actions-and-functions/)，按名称调用函数。渲染器没有本地实现，因此它发送一条带有字段值的 `callAgentFunction` 消息，智能体以 `agentFunctionResponse` 回答：`true`、`false` 或错误。问题文本保留在你的服务端，每会话速率限制可防止繁忙的表单推高你的模型账单。

该图显示了三种可能的响应。概率是示意性的；消息形状、错误代码和文本是协议和该包自身的。



```mermaid
sequenceDiagram
  participant R as Renderer
  participant A as Agent: AgentFunction agenda_on_topic
  participant D as Decision model
  R->>A: callAgentFunction {"@call": "agenda_on_topic", args: {value}}
  A->>A: max_input_length, SessionRateLimiter(session_id)
  alt within quota
    A->>D: DecisionBatch(state=value, one yes-or-no question)
    D-->>A: P(yes)
    A-->>R: agentFunctionResponse {value: P(yes) >= 0.5}
  else over quota
    A-->>R: agentFunctionResponse {error: RATE_LIMITED}
  end
```



图中每种响应的含义：

- **`value: true`：** 渲染器为 `agenda_on_topic` 发送带有字段值的 `callAgentFunction`。智能体检查长度和会话的速率限制，询问 `predicate:agenda_on_topic`，并以 `value: true` 回复。检查通过。
- **`value: false`：** 对离题议程的相同调用得到 `value: false`。字段显示检查的消息，具有相同检查的按钮被禁用。
- **`RATE_LIMITED` 错误：** 会话的调用次数超过限制允许的次数（默认每分钟 10 次），因此智能体在决策模型运行之前拒绝该调用。

#### Python

使用 `NamedPredicateSpec` 描述每个谓词，使用 `build_predicate_agent_functions` 将规范转换为智能体函数，将它们附加到你的组件目录，并通过 `RendererToAgentMessageProcessor` 提供调用：



```python
import asyncio
import json

from a2ui.core.basic_catalog import BasicCatalog
from a2ui.experimental.decision import MockDecisionModel
from a2ui.experimental.decision.rpc import (
    NamedPredicateSpec,
    SessionRateLimiter,
    build_predicate_agent_functions,
)
from a2ui.rpc import RendererToAgentMessageProcessor

AGENDA_ON_TOPIC = NamedPredicateSpec(
    name="agenda_on_topic",
    question_prompt="Is this meeting agenda about the product launch?",
)
rate_limiter = SessionRateLimiter()  # Share one limiter across requests.

async def main() -> None:
    functions = build_predicate_agent_functions(
        # Replace the mock with your decision model.
        MockDecisionModel(scripted_answers={"predicate:agenda_on_topic": 0.91}),
        [AGENDA_ON_TOPIC],
        session_id="session-123",  # The verified session of this request.
        rate_limiter=rate_limiter,
    )
    catalog = BasicCatalog("v1.0").copy_with(agent_functions=functions)
    processor = RendererToAgentMessageProcessor([catalog])

    # What the renderer sends when the field's check runs.
    message = {
        "version": "1.0",
        "callAgentFunction": {
            "surfaceId": "meeting",
            "functionCallId": "chk_7",
            "callFunction": {
                "@call": "agenda_on_topic",
                "catalogId": catalog.catalog_id,
                "args": {"value": "Launch review: timeline, owners, go or no-go"},
            },
        },
    }
    result = await processor.process_message(message)
    for reply in result.replies:
        print(json.dumps(reply.model_dump(by_alias=True, exclude_unset=True)))

asyncio.run(main())
```





```text title="Output"
{"version": "1.0", "agentFunctionResponse": {"functionCallId": "chk_7", "value": true}}
```



- 当 P(yes) 至少为 0.5 时，答案为 `true`。
- 将速率限制器键控在请求的已验证会话上，绝不要键控在来自渲染器的 `surfaceId` 上。`SessionRateLimiter` 默认允许每 60 秒 10 次调用。被拒绝的调用返回错误代码 `RATE_LIMITED`，决策模型失败返回带有固定消息的 `EXECUTION_ERROR`，因此不会泄露任何细节。
- 函数的模式只接受字符串 `value`。如果你验证的界面面使用 `{"@path": ...}` 绑定检查的参数，请使用也接受路径的模式声明该函数，如 Typeahead 示例所做的那样。

#### TypeScript

TypeScript Agent SDK 中尚不可用决策模型。`a2ui-agent-experimental` 包仅支持 Python。

#### Dart

Dart Agent SDK 中尚不可用决策模型。`a2ui-agent-experimental` 包仅支持 Python。

在 [Typeahead 示例](#typeahead-build-a-screen-while-the-user-types)中查看其运行。

## 运行示例

[A2UI labs 仓库](https://github.com/a2ui-project/labs)中的两个示例端到端地运行这些策略。每个示例在没有 API 密钥的情况下以带标签的关键词替身（`RuleStandIn`）启动，并在你设置 `DECISION_BACKEND` 时切换到真实的决策模型。使用 `DECISION_BACKEND=gemini` 时，设置 `GEMINI_DECISION_MODEL=gemini-decision-2` 以在 Gemini Decision 2 上运行。下面的录制是在 `gemini-decision-2` 上捕获的。每个录制右侧的跟踪面板列出每次决策调用及其问题 id 和概率。要自己运行它们，可以逐步运行，或从一条提示词交给你的编码智能体，请参阅[决策模型快速入门](/quickstart/decision-models/)。### Typeahead：在用户输入时构建界面

[Typeahead](https://github.com/a2ui-project/labs/tree/main/samples/typeahead) 根据用户输入的内容组装会议卡片，直到需要 Express 回退时才调用 LLM。它结合了 `DecisionCascadeRouter`、`ToolPointerBinder`、`GatedTemplateEvaluator`、一个决策谓词和 Express 回退。

录制中发生的过程：

1. **`Schedule a meeting`：** 路由器对 `gate:needs_ui` 回答 yes，并用 `meeting` 模板回答 `route:template`，因此卡片以空字段出现。
2. **`…with Priya Tuesday at 3pm for 30 min on video`：** 模板已锁定，因此后续按键会跳过路由器。`ToolPointerBinder` 填充每个槽位（`bind:…:who`、`…:day`、`…:time`、`…:length`），并且 `GatedTemplateEvaluator` 对 `gate:video_row` 回答 yes，从而显示视频行。
3. **议程 `Team offsite ideas`，然后 `Launch checklist review`：** `TextField` 检查会在服务端调用 `agenda_on_topic`。第一个议程得到 `false`，并保持 **Send invite** 禁用。第二个得到 `true`，并启用它。
4. **`What is the baggage fee?`：** 路由器对 `gate:needs_ui` 回答 no。卡片被移除，回复保持为文本。
5. **`Split a $120 dinner bill between 4 friends`：** 没有模板匹配，因此路由器保留 18 个 Basic 组件目录组件中的 10 个（`prune:*`）。随后 LLM 使用这个更小的组件目录在 Express 中编写界面。

各策略在代码中的位置：

| 策略                                                               | 文件                                                                                                                              |
| :--------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------- |
| 路由器、模板和谓词定义                         | [`server/surfaces.py`](https://github.com/a2ui-project/labs/blob/main/samples/typeahead/server/surfaces.py)                       |
| `DecisionCascadeRouter`、`ToolPointerBinder`、`GatedTemplateEvaluator` | [`server/pipeline.py`](https://github.com/a2ui-project/labs/blob/main/samples/typeahead/server/pipeline.py)                       |
| `build_predicate_agent_functions` 和函数端点            | [`server/rpc_validation.py`](https://github.com/a2ui-project/labs/blob/main/samples/typeahead/server/rpc_validation.py)           |
| Express 回退                                                       | [`server/fallback.py`](https://github.com/a2ui-project/labs/blob/main/samples/typeahead/server/fallback.py)                       |
| Lit 客户端和跟踪面板                                             | [`client/src/typeahead-shell.ts`](https://github.com/a2ui-project/labs/blob/main/samples/typeahead/client/src/typeahead-shell.ts) |

### Card Dealer：向纯文本智能体添加卡片

[Card Dealer](https://github.com/a2ui-project/labs/tree/main/samples/card-dealer) 保持现有聊天智能体的提示词不变，并在每次回复后运行 `ProseSurfaceUpgrader`。

录制中发生的过程：

1. **Live Chat，`Where is my order ORD-8492?`：** 智能体以文本回复。`gate:has_structured_content` 通过，`select:template` 选择 `order_details`，提取器将每个字段都锚定到回复中，因此文本下方出现订单卡片。
2. **Live Chat，`How should I debug high CPU on Linux?`：** 回复是建议，而不是记录。门控答案低于 `gate_threshold`，因此 `upgrade()` 弃权，回复保持为文本。
3. **Direct Prose：** 粘贴的回复经过同一个升级器。订单回复得到 `order_details` 卡片，滑雪度假村回复得到 `resort_status` 卡片。

各部分在代码中的位置：

| 部分                                                       | 文件                                                                                                              |
| :--------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------- |
| `ProseSurfaceUpgrader` 设置以及每次回复后的调用 | [`server/upgrader.py`](https://github.com/a2ui-project/labs/blob/main/samples/card-dealer/server/upgrader.py)     |
| 每张卡片的 `ProseTemplateSpec` 和 `TypedFieldSpec`     | [`server/templates.py`](https://github.com/a2ui-project/labs/blob/main/samples/card-dealer/server/templates.py)   |
| `FieldExtractor` 实现                           | [`server/extractors.py`](https://github.com/a2ui-project/labs/blob/main/samples/card-dealer/server/extractors.py) |
| 未修改的纯文本智能体                            | [`server/chat_agent.py`](https://github.com/a2ui-project/labs/blob/main/samples/card-dealer/server/chat_agent.py) |

每个示例的 README 都列出了其先决条件、`./run.sh` 启动器以及录制中使用的输入。

## 延迟与评估

[Typeahead 示例](https://github.com/a2ui-project/labs/tree/main/samples/typeahead) 报告了一个决策批次的延迟，中位数为六个问题，每个模型 30 个批次：

| 决策模型      | 中位数 | 第 95 百分位 |
| :------------------ | -----: | --------------: |
| Jev（`jev-1.14.0`）  | 117 ms |          211 ms |
| `gemini-decision-2` | 289 ms |          461 ms |

对于简单工作负载，Jev 在此基准测试中更快。对于更大的组件目录以及包含媒体的请求，更推荐 `gemini-decision-2`，因为它每次请求最多接受 262k 个 token，而 Jev 为 64k，并且还支持图像、音频、视频和 PDF。

这些是示例基准脚本中的每批次数据，而不是端到端轮次时间。计时因地区和网络而异。要复现 Gemini 行，请使用 `DECISION_BACKEND=gemini` 和 `GEMINI_DECISION_MODEL=gemini-decision-2` 运行示例的 `scripts/benchmark.py`。

[A2UI 评估框架](https://github.com/a2ui-project/a2ui/tree/main/eval) 还有一个 `decision` 策略，会在项目的数据集上运行 `DecisionFormat`，与 Express 并列，供维护者比较这两种格式。

## 相关页面

- [推理格式](/concepts/inference-formats/) 解释了格式如何将模型输出转换为 A2UI 消息。
- [如何扩展 A2UI 智能体 SDK](/guides/extending-the-agent-sdk/) 记录了此包所基于的扩展点。
- [智能体 SDK 扩展](/ecosystem/extensions/) 列出了此包和其他扩展。