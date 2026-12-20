# 使用宏

> 在服务端使用 @macro 定义复合 UI 组件，并将其展开为客户端支持的、可复用的组件目录组件。

规范 URL：https://a2ui.org/guides/macros/

宏让你能够在服务端定义复合 UI 组件，这些组件可以通过编程方式注入服务端数据，并在任何消息到达渲染器之前，展开为客户端支持的灵活、可复用的[组件目录](/concepts/catalogs/)组件（来自基础组件目录、你自己的自定义组件目录，或两者兼有）。由于渲染器只接收客户端已经实现的组件，你可以在服务端添加或更改宏，而无需发布新的客户端代码。

> **注意**
> 宏目前可在 Python [智能体 SDK](/concepts/sdks/#agent-sdk)（`a2ui-agent-sdk`）中使用，其他语言的支持即将推出。

## 宏的工作原理

当语言模型每一轮都从底层原语构建 UI 时，像航班摘要或产品卡片这样的重复模式需要许多行嵌套组件。使用宏，你只需在服务端编写一次函数来组装该模式。

宏在以下情况下很有用：

1. 让模型编写一次调用而不是嵌套的组件树，从而减少输出 token 和延迟。
2. 由于你的服务端代码构建组件层级，保持各轮之间的布局一致。
3. 从服务端数据库和 API 查找数据，接受来自模型的标识符并在服务端填充组件。
4. 仅通过服务端部署即可发布新的领域组件，使用客户端已经渲染的组件目录组件。

在下面的序列中，[`MacroExpander`](/concepts/glossary/#macroexpander) 在模型调用的两侧都起作用。在推理之前，它将每个宏的组件模式添加到系统提示中的组件目录。在推理之后，它拦截每个宏调用，运行你的宏函数，并为渲染器输出扁平的组件目录组件。



```mermaid
sequenceDiagram
    participant Model
    participant Agent as Agent server
    participant Expander as MacroExpander
    participant Renderer
    Agent->>Expander: Add macro schemas to catalog
    Expander-->>Agent: Inference catalog
    Agent->>Model: System prompt with FlightCard(...) signature
    Model-->>Agent: root = FlightCard("OS 87", ...)
    Agent->>Expander: Expand macro calls in messages
    Expander-->>Agent: Expanded catalog components
    Agent->>Renderer: createSurface with catalog components
```



### 示例：宏、模型调用和展开输出

这是一个 `FlightCard` 宏。`flight` 和 `route` 参数接受静态字符串，而 `status` 使用 `DynamicString`，以便它可以绑定到[数据模型](/concepts/data-binding/)：



```python title="flight_macros.py"
from a2ui.builder.v1_0 import Card, Column, DynamicString, Text
from a2ui.transformers.macros import macro

@macro
def FlightCard(flight: str, route: str, status: DynamicString) -> Card:
    """Summary card for a flight with a live status line.

    Args:
        flight: Flight number, such as "OS 87".
        route: Departure and arrival cities, such as "Vienna to New York".
        status: Current status text or data binding.
    """
    return Card(
        child=Column(
            children=[
                Text(text=f"### {flight}"),
                Text(text=route, variant="caption"),
                Text(text=status),
            ]
        )
    )
```



使用 [Express](/concepts/inference-formats/) 推理格式，模型用一行调用 `FlightCard`：



```text title="Model output"
Your flight is boarding.
<a2ui>
$/flight/status = "Boarding"
root = FlightCard("OS 87", "Vienna to New York", $/flight/status)
</a2ui>
```



`MacroExpander` 在服务端运行 `FlightCard`，并将展开后的组件通过网络发送，其中静态参数已固化，且保留了 `/flight/status` 数据绑定：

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
          "component": "Text",
          "id": "root__text_1",
          "text": "### OS 87"
        },
        {
          "component": "Text",
          "id": "root__text_2",
          "text": "Vienna to New York",
          "variant": "caption"
        },
        {
          "component": "Text",
          "id": "root__text_3",
          "text": {"@path": "/flight/status"}
        },
        {
          "component": "Column",
          "id": "root__column_1",
          "children": ["root__text_1", "root__text_2", "root__text_3"]
        },
        {
          "component": "Card",
          "id": "root",
          "child": "root__column_1"
        }
      ],
      "dataModel": {
        "flight": {"status": "Boarding"}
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
          "component": "Text",
          "id": "root__text_1",
          "text": "### OS 87"
        },
        {
          "component": "Text",
          "id": "root__text_2",
          "text": "Vienna to New York",
          "variant": "caption"
        },
        {
          "component": "Text",
          "id": "root__text_3",
          "text": {"path": "/flight/status"}
        },
        {
          "component": "Column",
          "id": "root__column_1",
          "children": ["root__text_1", "root__text_2", "root__text_3"]
        },
        {
          "component": "Card",
          "id": "root",
          "child": "root__column_1"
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
        "flight": {"status": "Boarding"}
      }
    }
  }
]
```



## 配置宏

以下步骤使用 `BasicCatalog("1.0")` 将宏集成到 Python 智能体中。你不需要使用基础组件目录：相同的工作流程也适用于你自己的自定义组件目录，如[使用自定义组件目录的宏](#macros-with-custom-catalogs)所示。

### 步骤 1：安装 Python 智能体 SDK

使用 `pip`（或 `uv add a2ui-agent-sdk`）安装 `a2ui-agent-sdk`：



```bash
pip install a2ui-agent-sdk
```



### 步骤 2：定义宏

用 `@macro` 装饰 Python 函数并返回单个根构建器组件。`@macro` 会检查参数类型提示和文档字符串中的 `Args:` 块，以生成模型看到的组件模式：



```python title="flight_macros.py"
from a2ui.builder.v1_0 import (
    Action,
    Button,
    Card,
    Column,
    DynamicString,
    Text,
)
from a2ui.transformers.macros import macro

@macro
def FlightCard(
    flight: str,
    route: str,
    status: DynamicString,
    on_rebook: Action,
) -> Card:
    """Summary card for a flight with a live status line and rebook button.

    Args:
        flight: Flight number, such as "OS 87".
        route: Departure and arrival cities, such as "Vienna to New York".
        status: Current status text or data binding.
        on_rebook: Action sent when the user clicks Rebook.
    """
    return Card(
        child=Column(
            children=[
                Text(text=f"### {flight}"),
                Text(text=route, variant="caption"),
                Text(text=status),
                Button(child=Text(text="Rebook"), action=on_rebook),
            ]
        )
    )
```



由于宏是在你的服务端运行的常规 Python 代码，它还可以接受标识符（例如 `flight_id: str`），在数据库或服务中查找记录，并直接填充返回的组件。

### 步骤 3：设置展开器和请求处理器

使用你的宏列表创建一个 `MacroExpander`，创建一个包含宏模式的推理组件目录，并将该组件目录传递给 `A2uiRequestProcessor`：



```python title="agent.py"
from a2ui.core.basic_catalog import BasicCatalog
from a2ui.processor import A2uiRequestProcessor
from a2ui.transformers.macros import MacroExpander

from flight_macros import FlightCard

expander = MacroExpander([FlightCard], on_error="raise")
inference_catalog = expander.transform_to_inference_catalog(BasicCatalog("1.0"))

processor = A2uiRequestProcessor(catalogs=[inference_catalog])
system_prompt = processor.prompt_snippet  # Append to your model's system instruction.
```



`MacroExpander` 与 `A2uiRequestProcessor` 并行运行，而不是作为 `CatalogConfig.transformers` 条目运行，因为它在推理之前（将宏模式添加到组件目录）和解析之后（展开传出消息中的宏调用）都起作用。由于 `MacroExpander` 跨轮次跟踪活动的界面面组件目录，在多会话服务端中，请为每个会话创建一个 `MacroExpander`（或将 `surface_catalogs` 传递给 `transform_to_transport`）。`A2uiRequestProcessor` 默认使用 Express 推理格式，并可与通过 `format_factory` 传入的任何格式工厂配合使用。

### 步骤 4：解析模型输出并展开宏

在你的模型响应后，使用 `processor.parse_response` 解析响应，并在为客户端序列化消息之前，将每个 `A2uiPart` 通过 `expander.transform_to_transport` 处理：



```python title="agent.py (continued)"
from a2ui.parser import A2uiPart, TextPart

# llm_output = call_your_model(system_prompt, user_message)
parts = processor.parse_response(llm_output)

text_reply: list[str] = []
transport_messages = []

for part in parts:
    if isinstance(part, TextPart):
        text_reply.append(part.text)
    elif isinstance(part, A2uiPart):
        transport_messages.extend(expander.transform_to_transport(part.a2ui))

wire_payload = [
    msg.model_dump(by_alias=True, exclude_none=True)
    for msg in transport_messages
]
```



将 `wire_payload` 通过你的传输发送给渲染器，同时将任何对话文本放在 `text_reply` 中。

## 使用自定义组件目录的宏

宏使用带类型的 Python 构建器类来构建组件树。基础组件目录的构建器类随 `a2ui.builder.v1_0` 和 `a2ui.builder.v0_9` 提供。当你定义[自定义组件目录](/guides/defining-a-catalog/)时，A2UI CLI（`a2ui`）会直接从你的组件目录 JSON 文件生成这些 Python 构建器类。

### 步骤 1：安装 A2UI CLI

使用发布安装脚本安装独立的 `a2ui` 二进制文件。两个脚本都会验证下载归档的 SHA-256 校验和，且不需要管理员权限：

#### macOS 和 Linux



```bash
curl -fsSL https://raw.githubusercontent.com/a2ui-project/a2ui/main/scripts/public/install_cli.sh | sh
```



将 `a2ui` 安装到 `${XDG_BIN_HOME:-$HOME/.local/bin}`。确保该目录在你的 `PATH` 中，或者将 `A2UI_INSTALL_DIR`（以及可选的 `A2UI_VERSION`）传递给 `sh`，如 `curl -fsSL ... | A2UI_INSTALL_DIR="$HOME/bin" sh` 所示。

#### Windows



```powershell
irm https://raw.githubusercontent.com/a2ui-project/a2ui/main/scripts/public/install_cli.ps1 | iex
```



将 `a2ui.exe` 安装到 `%LOCALAPPDATA%\Programs\a2ui\bin` 并将其添加到你的用户 `PATH`。设置 `$env:A2UI_INSTALL_DIR` 或 `$env:A2UI_VERSION` 以自定义目录或版本。

### 步骤 2：为你的组件目录生成构建器类

假设你有一个 `travel_catalog.json` 文件，它定义了一个 `BoardingPass` 组件（并且你的客户端渲染器注册了匹配的 `BoardingPass` 部件）。

<details>
<summary>示例 <code>travel_catalog.json</code></summary>



```json title="travel_catalog.json"
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "catalogId": "https://example.com/catalogs/travel/v1/catalog.json",
  "protocolVersion": "1.0",
  "components": {
    "BoardingPass": {
      "type": "object",
      "description": "A boarding pass with a scannable code.",
      "properties": {
        "component": {"const": "BoardingPass"},
        "passenger": {"type": "string"},
        "seat": {"type": "string"},
        "gate": {"$ref": "common_types.json#/$defs/DynamicString"}
      },
      "required": ["component", "passenger", "seat", "gate"]
    }
  },
  "$defs": {
    "anyComponent": {
      "oneOf": [{"$ref": "#/components/BoardingPass"}],
      "discriminator": {"propertyName": "component"}
    },
    "anyFunction": {"not": {}}
  }
}
```



</details>

使用 `--lang python` 运行 `a2ui codegen`，从你的组件目录模式生成 Python 构建器模块：



```bash
a2ui codegen --lang python --catalog travel_catalog.json --out travel_builders.py --catalog-name travel
```



生成的 `travel_builders.py` 文件包含你组件目录中每个组件的带类型 `ComponentBuilderNode` 子类：



```python title="travel_builders.py (excerpt)"
class BoardingPass(ComponentBuilderNode):
    r"""A boarding pass with a scannable code."""

    component: Literal["BoardingPass"] = "BoardingPass"
    passenger: str
    seat: str
    gate: str | DataBinding | FunctionCall
```



每当 `travel_catalog.json` 发生变化时，请重新运行 `a2ui codegen`，而不是手动编辑生成的文件。### 步骤 3：使用生成的构建器编写宏

将生成的构建器类导入到宏中。在 A2UI v1.0 中，单个界面面可以组合来自多个组件目录的组件，因此宏可以将你的自定义 `BoardingPass` 与来自 `BasicCatalog("1.0")` 的布局组件混合使用：



```python title="trip_macros.py"
from a2ui.builder.v1_0 import Card, Column, DynamicString, Text
from a2ui.transformers.macros import macro

from travel_builders import BoardingPass

@macro
def TripSummary(passenger: str, seat: str, gate: DynamicString) -> Card:
    """Trip summary card containing a boarding pass.

    Args:
        passenger: Passenger full name.
        seat: Assigned seat number.
        gate: Departure gate text or data binding.
    """
    return Card(
        child=Column(
            children=[
                Text(text=f"### Have a good trip, {passenger}"),
                BoardingPass(passenger=passenger, seat=seat, gate=gate),
            ]
        )
    )
```



使用 `Catalog.from_json` 加载你的自定义组件目录，并将所有传输组件目录传递给 `expander.transform_catalogs`。如果你的智能体仅使用自定义组件目录而不使用基础组件目录，则改为传递 `[travel_catalog]`：



```python title="agent.py"
import json
from pathlib import Path

from a2ui.core import Catalog
from a2ui.core.basic_catalog import BasicCatalog
from a2ui.parser import A2uiPart
from a2ui.processor import A2uiRequestProcessor
from a2ui.transformers.macros import MacroExpander

from trip_macros import TripSummary

travel_catalog = Catalog.from_json(
    json.loads(Path("travel_catalog.json").read_text())
)
basic_catalog = BasicCatalog("1.0")

expander = MacroExpander([TripSummary], on_error="raise")
inference_catalogs = expander.transform_catalogs([basic_catalog, travel_catalog])

processor = A2uiRequestProcessor(catalogs=inference_catalogs)
system_prompt = processor.prompt_snippet

# After receiving llm_output from the model:
parts = processor.parse_response(llm_output)
inference_messages = [
    msg for part in parts if isinstance(part, A2uiPart) for msg in part.a2ui
]
transport_messages = expander.transform_to_transport(inference_messages)
```



在 v1.0 中，`transform_catalogs` 会在扩展器上注册你的基础组件目录，并为宏追加一个仅用于推理的附属组件目录。当 `transform_to_transport` 展开 `TripSummary` 时，它会移除该附属组件目录，并自动将所属的 `catalogId` 标记到每个展开的 `Card`、`Column`、`Text` 和 `BoardingPass` 组件上。

## 参考

### 支持的参数类型

参数注解同时控制向模型展示的 JSON 模式，以及值是静态的还是响应式的：

- 普通 Python 类型（`str`、`int`、`float`、`bool`）仅接受静态字面值，这些值会在宏运行时固化到展开的组件中。向普通 `str` 参数传递数据绑定会导致验证失败。
- 响应式 A2UI 类型（`DynamicString`、`DynamicNumber`、`DynamicBoolean`、`DynamicStringList`）接受字面值或 `@path` / `@call` 绑定。当你将该参数传递给子组件属性时，绑定在渲染器上保持实时有效。

始终将宏参数视为不可信的模型输出，并对照后端数据验证标识符，而不是信任任意字符串。

下表列出了最常见的参数注解（展示 v1.0 模式定义）：

| Python 注解                                                       | 向模型展示的模式                                                                               | 传递给宏的值                                                                                  |
| :---------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------- |
| `str`、`int`、`float`、`bool`                                           | `string`、`integer`、`number`、`boolean`                                                                  | 静态字面值（拒绝数据绑定）。                                                              |
| `Literal[...]` 或 `Enum`（值为 `str`）                            | `enum`                                                                                                    | 静态字面值（`Enum` 参数以原始 `str` 形式到达，而不是 `Enum` 成员）。                           |
| `Sequence[V]`、`dict[str, V]`                                           | `array`、`object`                                                                                         | 列表或字典，其元素转换为 `V`。                                                                |
| `DynamicString`、`DynamicNumber`、`DynamicBoolean`、`DynamicStringList` | [`DynamicString`](/specification/v1.0/schemas/#common_types.json/$defs/DynamicString) 及相关类型   | 字面值、`DataBinding` 或 `FunctionCall`。                                                            |
| `Action`                                                                | [`Action`](/specification/v1.0/schemas/#common_types.json/$defs/Action)                                   | 由事件对象或函数调用构建的 `Action`。                                                       |
| `Child` 或组件类                                              | [`Child`](/specification/v1.0/schemas/#common_types.json/$defs/Child)（v0.9.1 中为 `ComponentId`）           | 指向另一个组件 ID 的 `ComponentRef`。                                                            |
| `ChildList` 或 `Sequence[Child]`                                        | [`ChildList`](/specification/v1.0/schemas/#common_types.json/$defs/ChildList)                             | `ComponentRef` 项的列表；`ChildList`（而非 `Sequence[Child]`）也接受 `DynamicChildList` 绑定。 |
| `CheckRule` 或 `Sequence[CheckRule]`                                    | [`CheckRule`](/specification/v1.0/schemas/#common_types.json/$defs/CheckRule)（或 `CheckRule` 的 `array`） | 用于输入验证的 `CheckRule` 实例。                                                               |
| `AccessibilityAttributes`                                               | [`AccessibilityAttributes`](/specification/v1.0/schemas/#common_types.json/$defs/AccessibilityAttributes) | `AccessibilityAttributes` 模型。                                                                            |

`@macro` 从 Google 风格（`Args:`）文档字符串、Sphinx 风格（`:param name:`）文档字符串或 `typing.Annotated[T, Field(description="...")]` 中读取参数描述。有关其他注解，包括 `DynamicValue`、`Extensions`、组件目录子模型（`TabItem`、`ChoicePickerOption`）和联合类型，请参阅[宏 README 中的参数类型映射表](https://github.com/a2ui-project/a2ui/blob/main/python/a2ui_agent/src/a2ui/transformers/macros/README.md#parameter-type-mapping)。

### 协议版本

要面向 A2UI v0.9.1 而不是 v1.0，请从 `a2ui.builder.v0_9` 导入构建器，并将单个组件目录（例如 `BasicCatalog("0.9.1")`）传递给 `expander.transform_to_inference_catalog`。不要在同一 `MacroExpander` 上混用 `v1_0` 和 `v0_9` 构建器或组件目录。

### 其他配置选项

#### 自定义宏名称和描述

通过向 `@macro` 传递参数（例如 `@macro("CustomCard")` 或 `@macro(name="CustomCard", description="...")`）来覆盖推断出的 PascalCase 组件名称或文档字符串描述。#### 错误处理（`on_error`）

使用默认的 `on_error="passthrough"` 时，宏在展开期间抛出参数异常或运行时异常会被记录日志并保持未展开状态，以便同级组件仍能展开（注意：客户端渲染器不实现未展开的宏组件）。向 `MacroExpander` 传入 `on_error="raise"`，以便在服务端抛出 `A2uiValidationError`，从而让智能体重试循环可以将错误发送回模型；结构性错误（`A2uiRecursionError`、`A2uiCatalogError` 以及协议版本不匹配）始终会抛出。

#### 过滤基础组件（`passthrough_components`）

默认情况下，基础组件目录中的所有组件与你的宏一起对模型可见。向 `MacroExpander` 传入 `passthrough_components=["Button"]` 以仅暴露特定的基础组件加上你的宏，或传入 `passthrough_components=[]` 以仅暴露你的宏。

#### 显式指定 `protocol_version`

`MacroExpander` 通常会根据宏的参数和返回注解或已注册的组件目录推断协议版本。如果 v1.0 宏仅使用版本中立的注解（例如 `str`、`int` 或 `Child`，且没有 v1.0 返回类型），并且你在注册任何 v1.0 组件目录之前使用 `expander.to_catalog()` 导出了独立的宏组件目录，请向 `MacroExpander(...)` 传入 `protocol_version="1.0"`。

#### 消除重复组件名称的歧义（`catalog_id`）

当多个已注册的 v1.0 组件目录定义了同名组件时，在实例化该构建器类时指定所属的组件目录，例如 `BoardingPass(..., catalog_id=TRAVEL_CATALOG_ID)`。

### 相关资源

- [宏 README](https://github.com/a2ui-project/a2ui/blob/main/python/a2ui_agent/src/a2ui/transformers/macros/README.md)，了解完整的 `@macro` 和 `MacroExpander` API 详情。
- [宏示例](https://github.com/a2ui-project/a2ui/tree/f7f75d31e24660c5f2db87618772c207532a8818/samples/community/macros)，已从仓库中移除（该链接显示其最后一个版本），用于展示使用服务端宏的 FastAPI 智能体和 React 客户端。
- [推理格式](/concepts/inference-formats/)，了解 Express 和 Direct JSON 的详细信息。