# 推理格式

> A2UI 如何通过 Express、Direct JSON 和自定义推理格式将线协议与模型生成解耦。

规范 URL：https://a2ui.org/concepts/inference-formats/

推理格式定义了语言模型在系统提示中读取、并在响应中写入的结构化记法，随后服务端将该输出编译为标准 A2UI [线消息](/concepts/messages/)。由于编译发生在服务端，无论模型以何种方式生成，每个客户端[渲染器](/concepts/sdks/#renderer-sdk)通过线协议收到的都是相同的 A2UI JSON。

在下图中，`A2uiRequestProcessor` 协调三个服务端阶段。首先，`PromptGenerator` 将协商后的[组件目录](/concepts/catalogs/)模式、`instructions` 和少样本 `examples` 转换为特定格式的提示片段。接着，模型在哨兵标签内（Express 使用 `<a2ui>...</a2ui>`，Direct JSON 使用 `<a2ui-json>...</a2ui-json>`）写入 UI 块，同时附带对话性文本。最后，`Parser` 或 `ResponseStream` 修复流式分块，将每个块编译为线 JSON，并依据 `RendererState` 校验每条消息。

## 线协议与生成格式

标准 JSON 非常适合作为智能体服务端与客户端渲染器之间的线协议：它自描述、与语言无关，并可直接由 JSON Schema 校验。然而，要求语言模型逐 token 输出原始线 JSON 会带来可避免的成本：

1. 重复的键（`"id"`、`"component"`、`"@path"`）和手写的组件标识符使原始线 JSON 的长度约为位置式构造函数调用的三倍。
2. 在系统提示中嵌入完整的 JSON Schema 所消耗的输入 token 约为紧凑组件签名的两倍。
3. 深层嵌套的花括号、引号和手动组件 ID 会增加语法错误和引用错误，在更小、更快的模型上尤其如此。

推理格式将最适合模型生成的内容与最适合渲染器消费的内容分离开来。[智能体 SDK](/concepts/sdks/#agent-sdk) 包含两种内置格式，并允许自定义实现：

| 格式        | 哨兵标签                     | SDK 支持                           | UI 表示方式                                                                                                             |
| :---------- | :--------------------------- | :--------------------------------- | :---------------------------------------------------------------------------------------------------------------------- |
| Express     | `<a2ui>...</a2ui>`           | TypeScript、Python、Dart（默认）   | 紧凑的位置式 DSL，包含嵌套组件调用和 `$/path` 数据赋值，编译为扁平线 JSON。                                           |
| Direct JSON | `<a2ui-json>...</a2ui-json>` | TypeScript、Python、Dart           | 由模型直接输出的标准 A2UI 线 JSON，支持 Markdown 围栏剥离和增量字符串修复。                                            |
| 自定义      | 由格式定义                   | TypeScript、Python、Dart           | 任何领域特定语法或针对模型定制的记法，基于 SDK 的 `InferenceFormatFactory` 契约实现。 |

并非所有 A2UI 智能体都使用自由形式的模型生成。受监管或确定性的工作流也可以直接在服务端代码中构造线消息（由分类器、状态机或[宏](/guides/macros/)驱动），并将生成的 JSON 发送给渲染器，而无需 LLM 编译步骤。

扩展包可以添加自己的格式。实验性 `a2ui-agent-experimental` 包中的 `DecisionFormat` 就是一个例子：模型写入一个说明要显示什么的紧凑块，由决策模型选择布局。参见[如何将决策模型与 A2UI 配合使用](/guides/decision-models/)。

## Express 与线 JSON

在 Express 中，模型使用位置参数或关键字参数调用组件构造函数，使用 `$/path = value` 写入[数据模型](/concepts/data-binding/)值，并内联嵌套子组件，而不是手动编造字符串 ID。

下面的示例使用了 Basic Catalog 中的 `Card`、`Column`、`Text` 和 `Button`；Express 会为你注册的任何自定义 `catalog.json` 动态推导签名（空白和缩进是可选的）：



```text title="Express block (indented for readability)"
<a2ui>
$/flight/number = "NH 105"
$/flight/gate = "B12"
root = Card(
  Column([
    Text($/flight/number),
    Text($/flight/gate, "caption"),
    Button(Text("Board now"), action=Event("check_in", {flight: $/flight/number}))
  ])
)
</a2ui>
```



当编译器读取该 `<a2ui>` 块时，它会将嵌套树展平并分配确定性 ID（`root`、`root_child`、`root_child_children_0` 等）。在 v1.0 中，初始数据赋值会合并到 `createSurface.dataModel` 中；在 v0.9.1 中，编译器会输出 `createSurface`、`updateComponents` 和 `updateDataModel`：

#### v1.0



```json
[
  {
    "version": "1.0",
    "createSurface": {
      "surfaceId": "main",
      "catalogId": "https://a2ui.org/specification/v1_0/catalogs/basic/catalog.json",
      "components": [
        {
          "id": "root",
          "component": "Card",
          "child": "root_child"
        },
        {
          "id": "root_child",
          "component": "Column",
          "children": ["root_child_children_0", "root_child_children_1", "root_child_children_2"]
        },
        {
          "id": "root_child_children_0",
          "component": "Text",
          "text": {"@path": "/flight/number"}
        },
        {
          "id": "root_child_children_1",
          "component": "Text",
          "text": {"@path": "/flight/gate"},
          "variant": "caption"
        },
        {
          "id": "root_child_children_2",
          "component": "Button",
          "child": "root_child_children_2_child",
          "action": {
            "event": {
              "name": "check_in",
              "context": {
                "flight": {"@path": "/flight/number"}
              }
            }
          }
        },
        {
          "id": "root_child_children_2_child",
          "component": "Text",
          "text": "Board now"
        }
      ],
      "dataModel": {
        "flight": {
          "number": "NH 105",
          "gate": "B12"
        }
      }
    }
  }
]
```



#### v0.9.1



```json
[
  {
    "version": "v0.9",
    "createSurface": {
      "surfaceId": "main",
      "catalogId": "https://a2ui.org/specification/v0_9/catalogs/basic/catalog.json"
    }
  },
  {
    "version": "v0.9",
    "updateComponents": {
      "surfaceId": "main",
      "components": [
        {
          "id": "root",
          "component": "Card",
          "child": "root_child"
        },
        {
          "id": "root_child",
          "component": "Column",
          "children": ["root_child_children_0", "root_child_children_1", "root_child_children_2"]
        },
        {
          "id": "root_child_children_0",
          "component": "Text",
          "text": {"path": "/flight/number"}
        },
        {
          "id": "root_child_children_1",
          "component": "Text",
          "text": {"path": "/flight/gate"},
          "variant": "caption"
        },
        {
          "id": "root_child_children_2",
          "component": "Button",
          "child": "root_child_children_2_child",
          "action": {
            "event": {
              "name": "check_in",
              "context": {
                "flight": {"path": "/flight/number"}
              }
            }
          }
        },
        {
          "id": "root_child_children_2_child",
          "component": "Text",
          "text": "Board now"
        }
      ]
    }
  },
  {
    "version": "v0.9",
    "updateDataModel": {
      "surfaceId": "main",
      "path": "/",
      "value": {
        "flight": {
          "number": "NH 105",
          "gate": "B12"
        }
      }
    }
  }
]
```



关于 Express 的完整语法，参见 [A2UI Express 规范提案](https://github.com/a2ui-project/a2ui/blob/main/specification/proposals/express/a2ui_express.md)。关于所有格式所面向的线消息模式，参见 Schema Explorer 中的 [`createSurface`](/specification/v1.0/schemas/#agent_to_renderer.json/$defs/CreateSurfaceMessage)、[`updateComponents`](/specification/v1.0/schemas/#agent_to_renderer.json/$defs/UpdateComponentsMessage) 和 [`updateDataModel`](/specification/v1.0/schemas/#agent_to_renderer.json/$defs/UpdateDataModelMessage)。

## 推理格式如何保持可互换

<span id="configuring-inference-formats-across-sdks"></span>

更换推理格式无需更改组件目录、少样本示例或客户端渲染器，因为[智能体 SDK](/concepts/sdks/#agent-sdk) 中的每种格式都共享三个设计特性：

1. 与组件目录无关的提示合成：格式的 `PromptGenerator` 不会硬编码组件名称，而是在运行时检查协商后的 `Catalog` 模式，以推导组件签名、函数签名和动态绑定规则。
2. 双向转换（`compile` 和 `decompile`）：除了将模型输出编译为线消息外，每种格式的 `Parser` 还可以将线消息反编译回该格式的文本记法。因此，结构化的少样本 `examples`、组件目录的 `instructions` 中带围栏的 `json` 消息块，以及先前的对话轮次都可以只以线消息形式编写一次，并自动以当前激活的格式呈现。3. 增量流编译与验证：一次性解析（`parseResponse` / `parse_response`）和分块流式处理（`openStream` / `open_stream`）都会将对话文本与 UI 哨兵块分离，在配置的 `progressiveKeys`（例如 `"text"`）上修复进行中的字符串字面量，在语句到达时发出增量传输增量，并依据 `RendererState` 验证每条消息，以便将格式错误的输出返回给模型进行自我纠正。

在智能体 SDK 中（提供 TypeScript、Python 和 Dart 版本；Swift 和 Kotlin 包侧重于客户端渲染），`A2uiGenerator` 默认为 `ExpressFormatFactory`，并可在全局或按请求接受任何 `InferenceFormatFactory`，同时保持提示生成和响应解析完全一致：

#### TypeScript



```typescript
import {
  A2uiGenerator,
  CatalogConfig,
  DirectJsonFormatFactory,
  ExpressFormatFactory,
} from '@a2ui/agent';

// Uses ExpressFormatFactory by default; pass any InferenceFormatFactory to change it.
const generator = new A2uiGenerator(
  [new CatalogConfig(catalog)],
  undefined,
  new ExpressFormatFactory(),
);

// Prompt synthesis and parsing stay the same regardless of format,
// and an individual request can override the format factory if needed.
const processor = generator.createProcessor(rendererCapabilities, new DirectJsonFormatFactory());
const systemPrompt = processor.promptSnippet;
const parts = processor.parseResponse(llmOutput);
```



#### Python



```python
from a2ui.inference_formats import DirectJsonFormatFactory, ExpressFormatFactory
from a2ui.processor import A2uiGenerator, CatalogConfig

# Uses ExpressFormatFactory by default; pass any InferenceFormatFactory to change it.
generator = A2uiGenerator(
    catalogs=[CatalogConfig(catalog=catalog)],
    inference_format_factory=ExpressFormatFactory(),
)

# Prompt synthesis and parsing stay the same regardless of format,
# and an individual request can override the format factory if needed.
processor = generator.create_processor(
    renderer_capabilities,
    inference_format_factory=DirectJsonFormatFactory(),
)
system_prompt = processor.prompt_snippet
parts = processor.parse_response(llm_output)
```



#### Dart



```dart
import 'package:a2ui_agent/a2ui_agent.dart';

void illustrateFormats(
  Catalog catalog,
  A2uiRendererCapabilities rendererCapabilities,
  String llmOutput,
) {
  // Uses ExpressFormatFactory by default; pass any InferenceFormatFactory to change it.
  final generator = A2uiGenerator(
    catalogs: [CatalogConfig(catalog)],
    inferenceFormatFactory: const ExpressFormatFactory(),
  );

  // Prompt synthesis and parsing stay the same regardless of format,
  // and an individual request can override the format factory if needed.
  final processor = generator.createProcessor(
    rendererCapabilities,
    inferenceFormatFactory: const DirectJsonFormatFactory(),
  );
  final systemPrompt = processor.promptSnippet;
  final parts = processor.parseResponse(llmOutput);
}
```



Express 以更低的 token 成本覆盖 v0.9、v0.9.1 和 v1.0 生成，而 Direct JSON 在以下场景中仍然有用：在 Python 中提供旧版 v0.8 载荷、调试原始传输载荷，或调用直接在 A2UI JSON 模式上微调的模型。尝试替代语法的团队实现相同的 `InferenceFormatFactory`、`PromptGenerator` 和 `Parser` 接口（参见[如何扩展 A2UI 智能体 SDK](/guides/extending-the-agent-sdk/)和 [`python/a2ui_agent/src/a2ui/inference_formats/experimental/`](https://github.com/a2ui-project/a2ui/tree/main/python/a2ui_agent/src/a2ui/inference_formats/experimental)）。

## Token 与延迟基准测试

下表显示了已退役的 54 样本 `core_v1_0` 套件的历史基准测试结果（在 `eval/` 中已被 `cuj_v1_0` 和 `protocol_v1_0` 赛道取代），使用 `gemini-3.8-flash`（`temperature=0.0`）。有关更早的基准测试背景，请参见[快速、可靠的 A2UI，支持可替换的推理格式](https://developers.googleblog.com/fast-reliable-a2ui/)。无论思考是禁用的（`thinking_budget=0`）还是不受限制的（默认），Express 都能减少提示 token 和生成代码 token，同时在准确率上与 Direct JSON 持平：

| 格式与思考模式           | 输入 token 中位数 | 代码 token 中位数 | 思考 token 中位数 | 输出总量中位数（`code + thinking`） | Pass@1 / Pass@2       | 评判质量 |
| :--------------------------------- | :------------------ | :----------------- | :--------------------- | :-------------------------------------- | :-------------------- | :------------ |
| Direct JSON（`thinking_budget=0`）  | 10,980              | 807                | 0                      | 811                                     | 98.1% / 98.1% (53/54) | 97.2%         |
| Express（`thinking_budget=0`）      | 6,000 (-45.4%)      | 297 (-63.2%, 2.7x) | 0                      | 299 (-63.1%)                            | 98.1% / 98.1% (53/54) | 97.2%         |
| Direct JSON（`unbounded` 思考） | 10,980              | 794                | 1,413                  | 2,320                                   | 98.1% / 98.1% (53/54) | 98.1%         |
| Express（`unbounded` 思考）     | 6,000 (-45.4%)      | 260 (-67.3%, 3.1x) | 1,447                  | 1,789 (-22.9%)                          | 98.1% / 98.1% (53/54) | 98.1%         |