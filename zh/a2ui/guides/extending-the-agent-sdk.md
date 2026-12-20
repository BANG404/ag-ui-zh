# 如何扩展 A2UI 智能体 SDK

> 使用自定义推理格式、组件目录转换器、组件目录提供程序、宏、RPC 处理程序和独立扩展包来扩展 A2UI 智能体 SDK。

规范 URL：https://a2ui.org/guides/extending-the-agent-sdk/

通过公开的、与框架无关的接口扩展 A2UI [智能体 SDK](/concepts/sdks/#agent-sdk)，以添加新的[推理格式](/concepts/inference-formats/)、转换组件目录、从自定义后端加载组件目录，或发布独立扩展包，而无需导入 SDK 私有内部实现。

已发布的扩展列在[智能体 SDK 扩展](/ecosystem/extensions/)中。第一个扩展 `a2ui-agent-experimental` 使用这些扩展点来构建带有决策模型的界面；参见[如何将决策模型与 A2UI 一起使用](/guides/decision-models/)。

## 扩展点一览

| 目标                                                   | 公开接口                                                                                                                                                                                       | 范围                    |
| :----------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :----------------------- |
| 添加新的 LLM 语法或传输表示法                  | `InferenceFormatFactory`, `InferenceFormat`, `PromptGenerator`, `Parser`, `ResponseStream`                                                                                                             | TypeScript、Python、Dart |
| 直接编译 Express DSL 模板                 | `ExpressCompiler`（TypeScript 和 Dart 中的根入口点；Python 中为 `a2ui.inference_formats.express`）                                                                                                | TypeScript、Python、Dart |
| 在提示/验证之前裁剪或重写组件目录 | `CatalogTransformer` 作用于 `CatalogConfig`                                                                                                                                                                | TypeScript、Python、Dart |
| 从数据库、服务或注册表加载组件目录    | `CatalogProvider`                                                                                                                                                                                      | TypeScript、Python、Dart |
| 定义服务端复合组件                | `@macro`, `MacroExpander`                                                                                                                                                                              | Python                   |
| 从自定义循环验证并提交消息        | `RendererState.commit`, `RendererState.surfaceCatalogs`（`surface_catalogs`）、`validatePayload`（`validate_payload`）                                                                                   | TypeScript、Python、Dart |
| 动态检查组件属性               | `CatalogSchemaInspector`, `resolveDefaultCatalogId`（`@a2ui/agent/experimental`, `a2ui.utils.experimental`, `package:a2ui_agent/experimental.dart`，临时方案，直到 `CatalogModel` 在 `a2ui-core` 中落地） | TypeScript、Python、Dart |
| 处理渲染器到智能体的 RPC 和客户端操作        | `RendererToAgentMessageProcessor`, `RendererFunctionCalls`                                                                                                                                             | TypeScript、Python、Dart |

## 从单一 SDK 入口点导入

每个智能体 SDK 都从一个公开入口点暴露其核心扩展契约，以便第三方包避免深层子模块导入。

#### TypeScript



```ts
import {
  A2uiGenerator,
  A2uiRequestProcessor,
  type CatalogProvider,
  type CatalogTransformer,
  ExpressCompiler,
  type InferenceFormat,
  type InferenceFormatFactory,
  Parser,
  PromptGenerator,
  RendererState,
} from '@a2ui/agent';
```



#### Python



```python
from a2ui.agent import (
    A2uiGenerator,
    A2uiRequestProcessor,
    CatalogProvider,
    CatalogTransformer,
    InferenceFormat,
    InferenceFormatFactory,
    MacroExpander,
    Parser,
    PromptGenerator,
    RendererState,
    ResponseStream,
    macro,
)
```



#### Dart



```dart
import 'package:a2ui_agent/a2ui_agent.dart';
```



## 实现自定义推理格式

要教会 LLM 一种新语法（例如领域特定的简写或结构化 DSL），请实现 `PromptGenerator`、`Parser`、`InferenceFormat` 和 `InferenceFormatFactory`。将你的工厂传递给 `A2uiGenerator` 或 `A2uiRequestProcessor`，或者将你的工厂创建的 `InferenceFormat` 传递给 `SkillGenerator`，以便生成的技能复用相同的提示钩子。

#### TypeScript



```ts
import {
  A2uiRequestProcessor,
  type AgentToRendererMessage,
  type CatalogApi,
  type InferenceFormat,
  type InferenceFormatFactory,
  Parser,
  PromptGenerator,
} from '@a2ui/agent';

// Implement Parser (compile, decompile, wrap, unwrap, etc.) for your syntax.
declare function createCustomParser(catalogs: CatalogApi[]): Parser;
declare const catalogs: CatalogApi[];

class CustomPromptGenerator extends PromptGenerator {
  constructor(catalogs: CatalogApi[]) {
    super(catalogs);
  }
  generateBaseRules(): string {
    return 'Wrap UI payloads inside <my-ui>...</my-ui>.';
  }
  protected renderCatalogInstructions(catalog: CatalogApi): string {
    return `Catalog: ${catalog.id}`;
  }
  protected renderExamples(_catalog: CatalogApi): string {
    return '';
  }
}

class CustomFormatFactory implements InferenceFormatFactory {
  createFormat(
    catalogs: CatalogApi[],
    _examples?: Record<string, AgentToRendererMessage[] | string>,
  ): InferenceFormat {
    return {
      promptGenerator: new CustomPromptGenerator(catalogs),
      createParser: () => createCustomParser(catalogs),
    };
  }
}

const processor = new A2uiRequestProcessor(catalogs, undefined, new CustomFormatFactory());
```



#### Python



```python
from collections.abc import Mapping, Sequence
from typing import Any

from a2ui.agent import (
    A2uiRequestProcessor,
    InferenceFormat,
    InferenceFormatFactory,
    Parser,
    PromptGenerator,
    RawResponsePart,
)
from a2ui.core import CatalogApi
from a2ui.core.basic_catalog import BasicCatalog
from a2ui.core.schema import AgentToRendererMessage, ProtocolVersion

class CustomParser(Parser):
    """Subclass Parser and implement its six abstract members."""

    def __init__(self, catalogs: Sequence[CatalogApi]) -> None:
        self._catalogs = list(catalogs)

    @property
    def catalogs(self) -> list[CatalogApi]:
        return list(self._catalogs)

    def has_format_content(self, content: str, complete: bool = False) -> bool:
        raise NotImplementedError()

    def wrap(self, blocks: Sequence[RawResponsePart]) -> str:
        raise NotImplementedError()

    def unwrap(self, content: str) -> list[RawResponsePart]:
        raise NotImplementedError()

    def compile(
        self, format_content: str, *, is_final: bool = True
    ) -> Sequence[AgentToRendererMessage | Mapping[str, Any]]:
        raise NotImplementedError()

    def decompile(self, a2ui_payload: Sequence[AgentToRendererMessage]) -> str:
        raise NotImplementedError()

class CustomPromptGenerator(PromptGenerator):
    def __init__(self, catalogs: Sequence[CatalogApi]) -> None:
        self._catalogs = list(catalogs)

    @property
    def catalogs(self) -> list[CatalogApi]:
        return list(self._catalogs)

    def generate_base_rules(self) -> str:
        return "Wrap UI payloads inside <my-ui>...</my-ui>."

    def generate_catalog_instructions(
        self,
        include_schema: bool = True,
        catalog: CatalogApi | None = None,
    ) -> str:
        del include_schema
        targets = [catalog] if catalog is not None else self._catalogs
        return "\n".join(f"Catalog: {c.catalog_id}" for c in targets)

    def generate_examples(
        self,
        catalog: CatalogApi | None = None,
        validate: bool = False,
    ) -> str:
        del catalog, validate
        return ""

class CustomFormat(InferenceFormat):
    def __init__(self, catalogs: Sequence[CatalogApi]) -> None:
        self._catalogs = list(catalogs)
        self._prompt = CustomPromptGenerator(self._catalogs)

    @property
    def prompt_generator(self) -> PromptGenerator:
        return self._prompt

    def create_parser(self) -> Parser:
        return CustomParser(self._catalogs)

class CustomFormatFactory(InferenceFormatFactory):
    def create_format(
        self,
        catalogs: Sequence[CatalogApi],
        examples: Sequence[Sequence[AgentToRendererMessage]] | None = None,
    ) -> InferenceFormat:
        del examples
        return CustomFormat(catalogs)

catalogs: list[CatalogApi] = [BasicCatalog(ProtocolVersion.V1_0)]
processor = A2uiRequestProcessor(catalogs, format_factory=CustomFormatFactory())
```



#### Dart



```dart
import 'package:a2ui_agent/a2ui_agent.dart';
import 'package:a2ui_core/a2ui_core.dart';

class CustomPromptGenerator extends PromptGenerator {
  CustomPromptGenerator(this.catalogs);

  @override
  final List<CatalogApi> catalogs;

  @override
  String generateBaseRules() => 'Wrap UI payloads inside <my-ui>...</my-ui>.';

  @override
  String generateCatalogInstructions({CatalogApi? catalog}) {
    final targets = catalog != null ? [catalog] : catalogs;
    return targets.map((c) => 'Catalog: ${c.id}').join('\n');
  }

  @override
  String generateExamples({CatalogApi? catalog}) => '';
}

class CustomFormat implements InferenceFormat {
  CustomFormat(this.catalogs)
    : promptGenerator = CustomPromptGenerator(catalogs);

  final List<CatalogApi> catalogs;

  @override
  final PromptGenerator promptGenerator;

  @override
  Parser createParser() => throw UnimplementedError('Return your Parser');
}

class CustomFormatFactory implements InferenceFormatFactory {
  const CustomFormatFactory();

  @override
  InferenceFormat createFormat(
    List<CatalogApi> catalogs, {
    List<List<AgentToRendererMessage>> examples = const [],
  }) => CustomFormat(catalogs);
}

// Wire the factory into A2uiRequestProcessor:
// final processor = A2uiRequestProcessor(
//   activeCatalogs: catalogs,
//   formatFactory: const CustomFormatFactory(),
// );
```



> **注意**
  `SkillGenerator` 直接调用按节划分的提示钩子，因此覆盖 `generate()` 会与生成的技能产生分歧：

- **TypeScript**：`generate()` 是具体实现；覆盖 `generateBaseRules()`、`renderCatalogInstructions(catalog)` 和 `renderExamples(catalog)`。
- **Python**：`generate()` 是 `@final`；覆盖 `generate_base_rules()`、`generate_catalog_instructions()` 和 `generate_examples()`。
- **Dart**：`generate()` 是 `@nonVirtual`；覆盖 `generateBaseRules()`、`generateCatalogInstructions()` 和 `generateExamples()`。

## 转换组件目录并定义宏

当你需要在提示和验证之前于运行时重写或裁剪组件目录时（例如 `ComponentPruningTransformer` 或 `FunctionPruningTransformer`），请使用 `CatalogTransformer` 作用于 `CatalogConfig`。转换后的组件目录按每个 `CatalogConfig` 计算一次，并在各请求之间复用。

对于使用 `@macro` 编写并用 `MacroExpander` 展开的服务端复合组件，参见[使用宏](/guides/macros/)。

## 模型提供程序和智能体框架

A2UI 智能体 SDK 有意对 LLM 客户端库、网络传输和凭据保持无关：

- **标准 LLM 提供程序**（Gemini、OpenAI、Anthropic、本地模型，或 ADK 和 LangGraph 等框架运行时）在 `a2ui-agent-sdk` 之外集成：将 `processor.prompt_snippet` 传入你的模型调用，并将流式文本块传入由 `processor.open_stream()` 返回的 `ResponseStream`（或将完整响应传递给 `processor.parse_response()`）。下面的 snake_case 名称遵循 Python SDK；TypeScript 和 Dart 暴露 camelCase 等价形式。参见[如何将 A2UI 集成到智能体中](/guides/agent-integration/)。
- **专用模型扩展**（例如自定义规划器或决策模型包）在其自己的扩展包中定义窄范围的异步可调用协议，并通过 `RendererState.commit` 或 `validate_payload`（TypeScript 和 Dart 中为 `validatePayload`）验证发出的 `AgentToRendererMessage` 载荷。

## 从自定义循环验证并提交消息

如果你的扩展直接合成 A2UI 消息（例如来自结构化模板或 `ExpressCompiler`），而不是解析 LLM 文本，请使用 `RendererState.commit` 以原子方式验证并提交批次，并使用 `surfaceCatalogs`（Python 中为 `surface_catalogs`）检查被跟踪的界面面。对于不改变会话 `RendererState` 的无状态验证，请调用 `validatePayload`（Python 中为 `validate_payload`）。#### TypeScript



```ts
import {
  type AgentToRendererMessage,
  type CatalogApi,
  ExpressCompiler,
  RendererState,
  validatePayload,
} from '@a2ui/agent';

declare const catalogs: CatalogApi[];

const compiler = new ExpressCompiler(catalogs);
const candidateMessages: AgentToRendererMessage[] = compiler.compile(
  'root = Text("Ready")',
  'status_1',
);

const state = new RendererState(catalogs);
const touched = state.commit(candidateMessages);
console.log(touched, state.surfaceCatalogs);

// Or validate statelessly without mutating state:
validatePayload(catalogs, candidateMessages);
```



#### Python



```python
from a2ui.agent import (
    RendererState,
    to_message_dicts,
    to_message_models,
    validate_payload,
)
from a2ui.core.basic_catalog import BasicCatalog
from a2ui.core.schema import ProtocolVersion

catalogs = [BasicCatalog(ProtocolVersion.V1_0)]
state = RendererState(catalogs)

candidate_messages = to_message_models([
    {
        "version": "1.0",
        "createSurface": {
            "surfaceId": "status_1",
            "catalogId": catalogs[0].catalog_id,
        },
    },
    {
        "version": "1.0",
        "updateComponents": {
            "surfaceId": "status_1",
            "components": [
                {"id": "root", "component": "Text", "text": "Ready"},
            ],
        },
    },
])

touched = state.commit(candidate_messages)
print(touched, state.surface_catalogs)
wire_payload = to_message_dicts(candidate_messages)

# Or validate statelessly without mutating state:
validate_payload(catalogs, candidate_messages)
```



#### Dart



```dart
import 'package:a2ui_agent/a2ui_agent.dart';
import 'package:a2ui_core/a2ui_core.dart';

void commitStatus(List<CatalogApi> catalogs) {
  final compiler = ExpressCompiler(catalogs);
  final List<AgentToRendererMessage> candidateMessages = compiler.compile(
    'root = Text("Ready")',
    surfaceId: 'status_1',
  );

  final state = RendererState(catalogs);
  final List<String> touched = state.commit(candidateMessages);
  print('$touched ${state.surfaceCatalogs}');

  // Or validate statelessly without mutating state:
  validatePayload(catalogs, candidateMessages);
}
```



## 动态检查组件目录模式

跨任意组件目录通用生成 UI 的扩展可以使用 `CatalogSchemaInspector` 和 `resolveDefaultCatalogId`（Python 中为 `resolve_default_catalog_id`）来检查组件、子插槽、操作和可绑定属性。这些实验性辅助函数从每个 SDK 的可选实验性入口点导出，在规范的 `CatalogModel` 落地到 `a2ui-core` 之前，它们是临时 API。

#### TypeScript



```ts
import {type CatalogApi} from '@a2ui/agent';
import {CatalogSchemaInspector, resolveDefaultCatalogId} from '@a2ui/agent/experimental';

declare const catalogs: CatalogApi[];

const inspectors = CatalogSchemaInspector.forCatalogs(catalogs);
const defaultCid = resolveDefaultCatalogId(catalogs);
if (defaultCid !== null) {
  const inspector = inspectors.get(defaultCid)!;
  for (const prop of inspector.componentPropertyInfos('Button')) {
    console.log(`Button.${prop.name}: kind=${prop.kind}, required=${prop.required}`);
  }
}
```



#### Python



```python
from a2ui.core.basic_catalog import BasicCatalog
from a2ui.core.schema import ProtocolVersion
from a2ui.utils.experimental import CatalogSchemaInspector, resolve_default_catalog_id

catalogs = [BasicCatalog(ProtocolVersion.V1_0)]
inspectors = CatalogSchemaInspector.for_catalogs(catalogs)
default_cid = resolve_default_catalog_id(catalogs)
assert default_cid is not None

inspector = inspectors[default_cid]
for prop in inspector.component_property_infos("Button"):
    print(f"Button.{prop.name}: kind={prop.kind}, required={prop.required}")
```



#### Dart



```dart
import 'package:a2ui_agent/experimental.dart';
import 'package:a2ui_core/a2ui_core.dart';

void inspectButtons(List<CatalogApi> catalogs) {
  final Map<String, CatalogSchemaInspector> inspectors =
      CatalogSchemaInspector.forCatalogs(catalogs);
  final String? defaultCid = resolveDefaultCatalogId(catalogs);
  if (defaultCid != null) {
    final CatalogSchemaInspector inspector = inspectors[defaultCid]!;
    for (final PropertyInfo prop in inspector.componentPropertyInfos('Button')) {
      print('Button.${prop.name}: kind=${prop.kind.name}, required=${prop.required}');
    }
  }
}
```



## 打包独立的 Python 扩展

要发布可复用的第三方扩展包：

1. 在 `pyproject.toml` 中仅依赖 `a2ui-core` 和 `a2ui-agent-sdk`，使核心逻辑不依赖智能体框架、传输层和 LLM 客户端。
2. 仅从顶层公共门面模块导入（`a2ui.agent`、`a2ui.constants`、`a2ui.core`、`a2ui.core.basic_catalog`、`a2ui.core.schema`、`a2ui.builder.v1_0`、`a2ui.inference_formats.express`，以及用于可选实验性模式检查的 `a2ui.utils.experimental`）。切勿深度导入内部子模块，即使它们没有前导下划线。
3. 在 CI 中使用 Ruff 的 `[tool.ruff.lint.flake8-tidy-imports.banned-api]` 强制执行边界（禁止内部 `a2ui.*` 子模块以及核心包中的任何智能体框架或传输层导入）。



```toml
[project]
name = "acme-a2ui-charts"
version = "0.1.0"
dependencies = [
    "a2ui-core>=0.8.0,<0.9.0",
    "a2ui-agent-sdk>=0.14.0,<0.15.0",
]
```



## 列出你的扩展

当你的包发布后，将其添加到 [Agent SDK 扩展](/ecosystem/extensions/#list-your-extension)，以便其他开发者能够找到它。