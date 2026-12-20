# 概述：A2UI 的工作原理

> A2UI 智能体 SDK、传输层和客户端渲染器如何协同工作，通过单个请求进行追踪。

规范 URL：https://a2ui.org/concepts/overview/

A2UI 让 AI 智能体以 JSON 消息流的形式描述交互式 UI，客户端应用使用自己的原生控件进行渲染。下面你将了解连接两侧的机制、它们如何协同工作，以及一个从用户提示到按钮点击的完整请求追踪。

---

## 生成 UI

在服务端，你使用[组件目录](/concepts/catalogs/)（`catalog.json`）配置 [A2UI 智能体 SDK](/concepts/sdks/#agent-sdk)，该目录描述了可在客户端渲染的 UI 组件和函数。SDK 的技能生成器根据该目录生成一个 A2UI 技能，其中包含提示指令和语法规则。你的智能体代码和 LLM 运行时位于 SDK 之外：它们将生成的 A2UI 技能与你的领域工具（例如航班搜索 API）一起使用，调用模型，并将其 UI 输出传递给 SDK 的编译器。编译器根据目录解析并验证内容，然后通过 AG-UI、A2A、MCP 或 WebSockets 等传输层发送布局（[`updateComponents`](/concepts/messages/)）和数据（[`updateDataModel`](/concepts/messages/)）消息。

在客户端，你的应用托管一个 [A2UI 渲染器](/concepts/sdks/#renderer-sdk)，它在屏幕上一个称为界面面的区域内使用原生平台控件绘制 UI。绑定到界面面[数据模型](/concepts/data-binding/)的控件会在用户交互时本地更新状态，而按钮点击等用户触发操作会将 [`action`](/concepts/actions-and-functions/) 消息发送回智能体。

虽然本页重点介绍在请求时生成 UI，但 A2UI 内容也可以预先编写并作为静态载荷发送（例如，通过智能体从 MCP 服务端返回给客户端），遵循传统的服务端驱动 UI 模式。

_在上图中，紫色标记你的服务端智能体代码，蓝色标记你的客户端应用，青色虚线轮廓标记两侧的 A2UI 库（服务端的智能体 SDK 和客户端的渲染器）。_

---

## 逐步生成

本页其余部分追踪一个航班预订请求经过管道的每个阶段：定义组件目录、生成技能、提示模型、编译和验证输出、在客户端渲染界面面，以及处理用户操作。

### 定义组件目录

你在 `catalog.json` 中定义客户端可以渲染的组件和函数。旅行应用可能会将基础组件目录与领域组件（如 `FlightCard`）配对。每个组件使用 JSON Schema 声明其属性，以便智能体 SDK 可以验证模型只发出客户端知道如何绘制的组件和属性：

#### v1.0

{/* prettier-ignore */}


```jsonc
{
  "protocolVersion": "1.0",
  "catalogId": "https://example.com/catalogs/travel/v1/catalog.json",
  "components": {
    "FlightCard": {
      "type": "object",
      "description": "Displays a flight segment with fare and passenger count.",
      "properties": {
        "component": {"const": "FlightCard"},
        "flightNumber": {
          "$ref": "common_types.json#/$defs/DynamicString",
          "description": "IATA flight designator, such as 'LH 454'."
        }
        // ... origin, destination, price, passengers
      },
      "required": ["component", "flightNumber", "origin", "destination", "price", "passengers"]
    }
    // ... other components and functions
  }
}
```



#### v0.9.1

{/* prettier-ignore */}


```jsonc
{
  "catalogId": "https://example.com/catalogs/travel/v0_9/catalog.json",
  "components": {
    "FlightCard": {
      "type": "object",
      "allOf": [
        {"$ref": "https://a2ui.org/specification/v0_9/common_types.json#/$defs/ComponentCommon"},
        {
          "type": "object",
          "description": "Displays a flight segment with fare and passenger count.",
          "properties": {
            "component": {"const": "FlightCard"},
            "flightNumber": {
              "$ref": "https://a2ui.org/specification/v0_9/common_types.json#/$defs/DynamicString",
              "description": "IATA flight designator, such as 'LH 454'."
            }
            // ... origin, destination, price, passengers
          },
          "required": ["component", "flightNumber", "origin", "destination", "price", "passengers"]
        }
      ],
      "unevaluatedProperties": false
    }
    // ... other components and functions
  }
}
```



### 生成技能

根据 `catalog.json`，智能体 SDK 的技能生成器构建一个 A2UI 技能，其中包含所选[推理格式](/concepts/inference-formats/)（例如 Express）的语法规则，以及直接从你的组件目录派生的组件和函数签名：



```text
---
name: a2ui
description: Generates interactive user interface components for user requests.
---

# A2UI Express DSL Output Contract

When your response includes a user interface, output it using A2UI Express. You may include conversational text around A2UI Express blocks, or reply in plain text when no user interface is needed.

IMPORTANT: You MUST always surround the entire A2UI Express block with the literal sentinel tags `<a2ui>` and `</a2ui>`...

## Grammar Rules

1. Component constructors can be assigned to variables or nested inline inside parent component arguments:
   ...
   Keyword arguments (`param=value`) and positional arguments with `_` placeholders are supported.
...
6. Data bindings: prefix absolute paths in the data model with '$', e.g., $/user/firstName.
...

## Positional Component Signatures
...
• FlightCard(flightNumber, origin, destination, price, passengers)
  - Description: Displays a flight segment with fare and passenger count.
  - flightNumber: IATA flight designator, such as 'LH 454'.
  ...
```



### 提示模型

用户在客户端应用中输入请求：

> _"今天从柏林到旧金山，10 月 19 日返回两张票。"_

然后你的智能体：

1. 调用其领域工具，例如 `searchFlights(from: "BER", to: "SFO", date: "2026-10-12")`，以获取航班和价格。
2. 判断带有乘客数量的表单在这里比一段文字更有用。
3. 加载生成的 A2UI 技能，并用航班数据提示模型。

### 编译和验证输出

模型流式输出其答案。它不必直接编写传输 JSON，而是可以使用紧凑的推理格式，例如 Express：



```text
<a2ui>
$/outbound/pax = 1
$/outbound/price = 455
$/return/pax = 2
$/return/price = 970

root = Card(Column([
  FlightCard(flightNumber="LH 454", origin="BER", destination="SFO", price=$/outbound/price, passengers=$/outbound/pax),
  FlightCard(flightNumber="UA 901", origin="SFO", destination="BER", price=$/return/price, passengers=$/return/pax),
  Button(Text("Confirm booking"), variant="primary", action=Event("confirm_booking", {outboundPax: $/outbound/pax, returnPax: $/return/pax}))
]))
</a2ui>
```



智能体 SDK 编译器在流到达时进行处理：

1. 将传入的令牌解析为中间表示。
2. 验证每个组件都存在于组件目录中，并且其属性与模式匹配，一旦出现无效输出就立即报告。
3. 发出传输消息：`createSurface` 在客户端打开界面面，`updateComponents` 发送经过验证的组件列表，`updateDataModel` 发送初始数据值。

#### 传输中的消息

下面的选项卡显示了此示例的 `createSurface`、`updateComponents` 和 `updateDataModel` 消息。组件 ID 由编译器选择；这里的 ID 是为了便于阅读。

#### v1.0

界面面创建消息，由 [`CreateSurfaceMessage`](/specification/v1.0/schemas/#agent_to_renderer.json/$defs/CreateSurfaceMessage) 定义（此处与下面的 `updateComponents` 和 `updateDataModel` 分开显示，以说明每种消息类型；在 v1.0 中，编译器还可以将初始 `components` 和 `dataModel` 内联到 `createSurface` 中）：



```json
{
  "version": "1.0",
  "createSurface": {
    "surfaceId": "flight-booking-surface",
    "catalogId": "https://example.com/catalogs/travel/v1/catalog.json"
  }
}
```



布局消息，由 [`UpdateComponentsMessage`](/specification/v1.0/schemas/#agent_to_renderer.json/$defs/UpdateComponentsMessage) 定义：



```json
{
  "version": "1.0",
  "updateComponents": {
    "surfaceId": "flight-booking-surface",
    "components": [
      {"id": "root", "component": "Card", "child": "layout_col"},
      {
        "id": "layout_col",
        "component": "Column",
        "children": ["flight_outbound", "flight_return", "submit_btn"]
      },
      {
        "id": "flight_outbound",
        "component": "FlightCard",
        "flightNumber": "LH 454",
        "origin": "BER",
        "destination": "SFO",
        "price": {"@path": "/outbound/price"},
        "passengers": {"@path": "/outbound/pax"}
      },
      {
        "id": "flight_return",
        "component": "FlightCard",
        "flightNumber": "UA 901",
        "origin": "SFO",
        "destination": "BER",
        "price": {"@path": "/return/price"},
        "passengers": {"@path": "/return/pax"}
      },
      {"id": "submit_label", "component": "Text", "text": "Confirm booking"},
      {
        "id": "submit_btn",
        "component": "Button",
        "child": "submit_label",
        "variant": "primary",
        "action": {
          "event": {
            "name": "confirm_booking",
            "context": {
              "outboundPax": {"@path": "/outbound/pax"},
              "returnPax": {"@path": "/return/pax"}
            }
          }
        }
      }
    ]
  }
}
```



数据消息，由 [`UpdateDataModelMessage`](/specification/v1.0/schemas/#agent_to_renderer.json/$defs/UpdateDataModelMessage) 定义：



```json
{
  "version": "1.0",
  "updateDataModel": {
    "surfaceId": "flight-booking-surface",
    "path": "/",
    "value": {
      "outbound": {"pax": 1, "price": 455},
      "return": {"pax": 2, "price": 970}
    }
  }
}
```



#### v0.9.1

界面面创建消息，由 [`CreateSurfaceMessage`](/specification/v0.9.1/schemas/#server_to_client.json/$defs/CreateSurfaceMessage) 定义：



```json
{
  "version": "v0.9",
  "createSurface": {
    "surfaceId": "flight-booking-surface",
    "catalogId": "https://example.com/catalogs/travel/v0_9/catalog.json"
  }
}
```



布局消息，由 [`UpdateComponentsMessage`](/specification/v0.9.1/schemas/#server_to_client.json/$defs/UpdateComponentsMessage) 定义：



```json
{
  "version": "v0.9",
  "updateComponents": {
    "surfaceId": "flight-booking-surface",
    "components": [
      {"id": "root", "component": "Card", "child": "layout_col"},
      {
        "id": "layout_col",
        "component": "Column",
        "children": ["flight_outbound", "flight_return", "submit_btn"]
      },
      {
        "id": "flight_outbound",
        "component": "FlightCard",
        "flightNumber": "LH 454",
        "origin": "BER",
        "destination": "SFO",
        "price": {"path": "/outbound/price"},
        "passengers": {"path": "/outbound/pax"}
      },
      {
        "id": "flight_return",
        "component": "FlightCard",
        "flightNumber": "UA 901",
        "origin": "SFO",
        "destination": "BER",
        "price": {"path": "/return/price"},
        "passengers": {"path": "/return/pax"}
      },
      {"id": "submit_label", "component": "Text", "text": "Confirm booking"},
      {
        "id": "submit_btn",
        "component": "Button",
        "child": "submit_label",
        "variant": "primary",
        "action": {
          "event": {
            "name": "confirm_booking",
            "context": {
              "outboundPax": {"path": "/outbound/pax"},
              "returnPax": {"path": "/return/pax"}
            }
          }
        }
      }
    ]
  }
}
```



数据消息，由 [`UpdateDataModelMessage`](/specification/v0.9.1/schemas/#server_to_client.json/$defs/UpdateDataModelMessage) 定义：



```json
{
  "version": "v0.9",
  "updateDataModel": {
    "surfaceId": "flight-booking-surface",
    "path": "/",
    "value": {
      "outbound": {"pax": 1, "price": 455},
      "return": {"pax": 2, "price": 970}
    }
  }
}
```



### 在客户端渲染

客户端通过其传输层（例如 AG-UI、A2A、MCP 或 WebSocket）接收 `createSurface`、`updateComponents` 和 `updateDataModel`，然后 A2UI 渲染器：

1. 创建由 `surfaceId` 标识的界面面，并将初始值存储在其数据模型中。
2. 将扁平组件列表和数据模型解析为从 `root` 开始的层级节点层，遵循每个 `child` 和 `children` ID 以及绑定路径引用（例如 `/outbound/pax`）到数据模型中的值。3. 根据该节点树构建原生控件，并将每个控件订阅到其绑定属性的更新。

此时，客户端的节点层将数据模型中解析后的值与组件层级合并。`Card`（`root`）包裹着 `Column`（`layout_col`），其中包含两个带有绑定价格和乘客数量的 `FlightCard` 节点，以及 `Button`（`submit_btn`）及其 `Text` 标签：



```text
Surface ("flight-booking-surface")
└── Card ("root")
    └── Column ("layout_col")
        ├── FlightCard ("flight_outbound")
        │     flightNumber: "LH 454"
        │     origin: "BER"
        │     destination: "SFO"
        │     price: 455        ← /outbound/price
        │     passengers: 1     ← /outbound/pax
        ├── FlightCard ("flight_return")
        │     flightNumber: "UA 901"
        │     origin: "SFO"
        │     destination: "BER"
        │     price: 970        ← /return/price
        │     passengers: 2     ← /return/pax
        └── Button ("submit_btn")
            │ variant: "primary"
            │ action: event "confirm_booking"
            │   outboundPax: 1  ← /outbound/pax
            │   returnPax: 2    ← /return/pax
            └── Text ("submit_label")
                  text: "Confirm booking"
```



### 处理用户操作

界面面渲染完成后，渲染器处理客户端上的本地状态编辑，并将显式的用户触发器发送回智能体：

1. 当用户点击去程 `FlightCard` 上的 `+` 将乘客数量提高到 `2` 时，`FlightCard` 会直接将 `2` 写入界面面数据模型中的 `/outbound/pax`。所有绑定到 `/outbound/pax` 的节点都会就地更新，且不会向智能体发送任何内容。
2. 当用户点击 _确认预订_ 时，渲染器触发 `Button` 节点的操作，根据当前数据模型解析其 `context` 路径，并向智能体发送一条 [`action`](/concepts/actions-and-functions/) 消息。

此示例的操作消息，在用户将去程数量提高到 `2` 之后：

#### v1.0

由 [`renderer_to_agent.json`](/specification/v1.0/schemas/#renderer_to_agent.json/properties/action) 定义：



```json
{
  "version": "1.0",
  "action": {
    "name": "confirm_booking",
    "surfaceId": "flight-booking-surface",
    "sourceComponentId": "submit_btn",
    "timestamp": "2026-10-12T08:30:00Z",
    "context": {"outboundPax": 2, "returnPax": 2}
  }
}
```



#### v0.9.1

由 [`client_to_server.json`](/specification/v0.9.1/schemas/#client_to_server.json/properties/action) 定义：



```json
{
  "version": "v0.9",
  "action": {
    "name": "confirm_booking",
    "surfaceId": "flight-booking-surface",
    "sourceComponentId": "submit_btn",
    "timestamp": "2026-10-12T08:30:00Z",
    "context": {"outboundPax": 2, "returnPax": 2}
  }
}
```