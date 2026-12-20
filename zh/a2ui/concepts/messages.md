# 消息

> A2UI 中的异步双向 JSON 消息类型和传输元数据。

规范 URL：https://a2ui.org/concepts/messages/

A2UI 智能体和客户端渲染器通过双向交换异步 JSON 消息进行通信，以管理 UI 界面面并处理用户交互。这些消息类型可以通过多种传输方式发送，包括 [智能体到智能体（A2A）](https://a2a-protocol.org) 和 [模型上下文协议（MCP）](https://modelcontextprotocol.io)。

除了显式的 A2UI 消息之外，实现还可以使用[元数据](#metadata)在其他用途的请求中包含渲染器上下文。例如，当用户发送文本提示时，渲染器可以将其支持的组件目录或已同步的界面面状态附加到发出的请求中。

---

## 智能体到渲染器的消息

智能体到渲染器的消息用于构建界面面、更新组件层级和响应式数据模型、清理界面面、调用客户端函数，以及返回智能体侧函数调用的结果。任一方向上的每条线上消息都是一个 JSON 对象，包含一个 `"version"` 字段（v1.0 中为 `"1.0"`，v0.9.1 中为 `"v0.9"` / `"v0.9.1"`）和一个消息键。

### createSurface

`createSurface` 消息分配一个由 `surfaceId` 标识的新 UI 界面面。`surfaceId` 在渲染上下文（渲染器上的 `MessageProcessor` 实例）内必须全局唯一，该上下文通常是一个对话。创建界面面会隐式实例化保留的 [`Surface`](/specification/v1.0/schemas/#common_types.json/$defs/Surface) 容器组件，其 `child: "root"`。在 v1.0 中，`createSurface` 还可以在 `metadata.extensions` 下包含可选的界面面级自定义扩展（[`Extensions`](/specification/v1.0/schemas/#common_types.json/$defs/Extensions)）。

#### 属性

| 属性        | 类型    | 必需                      | 描述                                                                                                                                                                                                  |
| :-------------- | :------ | :---------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `surfaceId`     | string  | 是                           | 界面面的唯一标识符。                                                                                                                                                                           |
| `catalogId`     | string  | 可选（v1.0），必需（v0.9.1） | 此界面面的默认组件目录标识符（例如 `travel:flights`）。在 v1.0 中，当此处省略时，单个组件（`@catalogId`）和函数调用（`catalogId`）可以指定自己的组件目录。 |
| `sendDataModel` | boolean | 可选                      | 当为 `true` 时，渲染器在发往创建智能体的每条消息的传输元数据（v1.0 中为 `a2uiRendererDataModel` / v0.9.1 中为 `a2uiClientDataModel`）中附加完整的界面面数据模型。             |
| `components`    | array   | 可选（v1.0）               | 初始的扁平组件定义列表，允许在单条消息中创建界面面。                                                                                                                        |
| `dataModel`     | object  | 可选（v1.0）               | 界面面的初始根数据模型 JSON 对象。                                                                                                                                                         |
| `metadata`      | object  | 可选（v1.0）               | 界面面级扩展容器，包含可选的 `extensions`（[`Extensions`](/specification/v1.0/schemas/#common_types.json/$defs/Extensions)）。                                                        |

> **注意**
  在 v1.0 中，`catalogId` 是可选的，`components` 和 `dataModel` 可以内联传入以在单条消息中初始化
  界面面，并且 v0.9.1 的 `theme` 属性已被移除，改为由宿主
  应用程序进行样式设置。

#### 示例

创建一个 `"flight_search"` 界面面：

#### v1.0



```json
{
  "version": "1.0",
  "createSurface": {
    "surfaceId": "flight_search",
    "catalogId": "https://a2ui.org/specification/v1_0/catalogs/basic/catalog.json",
    "sendDataModel": false,
    "components": [
      {
        "id": "root",
        "component": "Column",
        "children": ["title", "flight_card"]
      },
      {
        "id": "title",
        "component": "Text",
        "text": "Available Flights"
      },
      {
        "id": "flight_card",
        "component": "Card",
        "child": "flight_info"
      },
      {
        "id": "flight_info",
        "component": "Text",
        "text": {"@path": "/flights/0/summary"}
      }
    ],
    "dataModel": {
      "flights": [
        {"summary": "LH458 · BER -> SFO · $680", "price": 680}
      ]
    }
  }
}
```



#### v0.9.1



```json
{
  "version": "v0.9",
  "createSurface": {
    "surfaceId": "flight_search",
    "catalogId": "https://a2ui.org/specification/v0_9/catalogs/basic/catalog.json",
    "sendDataModel": false
  }
}
```



---

### updateComponents

`updateComponents` 消息在现有界面面中添加或替换组件定义。组件之间的关系通过扁平邻接列表中的 ID 引用来表达，而不是嵌套的 JSON 树，并且界面面中必须有一个组件具有 `id: "root"`。在 v1.0 中，`components` 中的单个组件定义还可以通过 `@metadata.extensions` 携带可选的组件级扩展（[`ComponentCommon`](/specification/v1.0/schemas/#common_types.json/$defs/ComponentCommon)）。

#### 属性

| 属性     | 类型   | 必需 | 描述                                                                                                                   |
| :----------- | :----- | :------- | :---------------------------------------------------------------------------------------------------------------------------- |
| `surfaceId`  | string | 是      | 要更新的界面面的标识符。                                                                                          |
| `components` | array  | 是      | 非空的扁平组件对象数组。其 `id` 已存在于界面面中的组件将替换已存储的定义。 |

#### 示例

使用 `Column`、标题 `Text` 和交互式 `Button` 填充界面面：

#### v1.0



```json
{
  "version": "1.0",
  "updateComponents": {
    "surfaceId": "flight_search",
    "components": [
      {
        "id": "root",
        "component": "Column",
        "children": ["header", "btn_select_lh458"]
      },
      {
        "id": "header",
        "component": "Text",
        "text": "Outbound Flights"
      },
      {
        "id": "btn_select_label",
        "component": "Text",
        "text": "Select LH458 ($680)"
      },
      {
        "id": "btn_select_lh458",
        "component": "Button",
        "child": "btn_select_label",
        "variant": "primary",
        "action": {
          "event": {
            "name": "select_flight",
            "userMessage": "Selected flight LH458",
            "context": {
              "flightId": "LH458",
              "price": {"@path": "/flights/0/price"}
            }
          }
        }
      }
    ]
  }
}
```



#### v0.9.1



```json
{
  "version": "v0.9",
  "updateComponents": {
    "surfaceId": "flight_search",
    "components": [
      {
        "id": "root",
        "component": "Column",
        "children": ["header", "btn_select_lh458"]
      },
      {
        "id": "header",
        "component": "Text",
        "text": "Outbound Flights"
      },
      {
        "id": "btn_select_label",
        "component": "Text",
        "text": "Select LH458 ($680)"
      },
      {
        "id": "btn_select_lh458",
        "component": "Button",
        "child": "btn_select_label",
        "variant": "primary",
        "action": {
          "event": {
            "name": "select_flight",
            "context": {
              "flightId": "LH458",
              "price": {"path": "/flights/0/price"}
            }
          }
        }
      }
    ]
  }
}
```



---

### updateDataModel

`updateDataModel` 消息使用 [RFC 6901 JSON Pointer](https://datatracker.ietf.org/doc/html/rfc6901) 在目标位置更新界面面数据模型，使智能体能够刷新绑定的值而无需重新发送组件定义。

#### 属性

| 属性    | 类型   | 必需                      | 描述                                                                                                                                                             |
| :---------- | :----- | :---------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------- || `surfaceId` | string | 是                           | 目标界面面的标识符。                                                                                                                                       |
| `path`      | string | 可选                      | RFC 6901 JSON Pointer，指示应用更新的位置（例如 `"/selectedFlight"`）。省略或设置为 `"/"` 时，更新将替换整个数据模型。 |
| `value`     | any    | 是（v1.0），可选（v0.9.1） | 要存储在 `path` 处的值。                                                                                                                                               |

> **注意**
  在 **v1.0** 中，`value` 为必填项；将 `"value": null` 设置为删除 `path` 处的键。在 **v0.9.1** 中，
  `value` 为可选项，省略 `value` 会移除 `path` 处的键。

#### 示例

#### v1.0

更新 `/selectedFlight`：



```json
{
  "version": "1.0",
  "updateDataModel": {
    "surfaceId": "flight_search",
    "path": "/selectedFlight",
    "value": {
      "flightId": "LH458",
      "status": "confirmed",
      "passengers": 2
    }
  }
}
```



在 v1.0 中通过设置 `"value": null` 删除 `/selectedFlight`：



```json
{
  "version": "1.0",
  "updateDataModel": {
    "surfaceId": "flight_search",
    "path": "/selectedFlight",
    "value": null
  }
}
```



#### v0.9.1

更新 `/selectedFlight`：



```json
{
  "version": "v0.9",
  "updateDataModel": {
    "surfaceId": "flight_search",
    "path": "/selectedFlight",
    "value": {
      "flightId": "LH458",
      "status": "confirmed",
      "passengers": 2
    }
  }
}
```



在 v0.9.1 中通过省略 `value` 删除 `/selectedFlight`：



```json
{
  "version": "v0.9",
  "updateDataModel": {
    "surfaceId": "flight_search",
    "path": "/selectedFlight"
  }
}
```



---

### deleteSurface

`deleteSurface` 消息指示渲染器卸载由 `surfaceId` 标识的界面面，并释放其组件树和数据模型状态。

#### 属性

| 属性    | 类型   | 必填 | 描述                        |
| :---------- | :----- | :------- | :--------------------------------- |
| `surfaceId` | string | 是      | 要删除的界面面的标识符。 |

#### 示例

删除 `"flight_search"` 界面面：

#### v1.0



```json
{
  "version": "1.0",
  "deleteSurface": {
    "surfaceId": "flight_search"
  }
}
```



#### v0.9.1



```json
{
  "version": "v0.9",
  "deleteSurface": {
    "surfaceId": "flight_search"
  }
}
```



---

### callRendererFunction（仅 v1.0）

`callRendererFunction` 消息是由智能体发起的远程过程调用（RPC），指示渲染器执行在客户端注册的组件目录函数（例如读取设备时区或屏幕尺寸）。只有将 `allowedCallers` 声明为 `"agentOnly"` 或 `"rendererOrAgent"` 的组件目录函数才能被智能体调用。

> **注意**
  `callRendererFunction` 在协议 v1.0 中引入。在 v0.9.1 中，`server_to_client.json` 未
  定义智能体到渲染器的函数调用消息。

#### 属性

| 属性         | 类型   | 必填 | 描述                                                                                                                                                       |
| :--------------- | :----- | :------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `functionCallId` | string | 是      | 此调用的唯一关联标识符，原样复制到 [`rendererFunctionResponse`](#rendererfunctionresponse-v10-only)。                               |
| `callFunction`   | object | 是      | [`FunctionCall`](/specification/v1.0/schemas/#common_types.json/$defs/FunctionCall) 对象，包含必填的 `@call`、必填的 `catalogId` 和可选的 `args`。 |
| `surfaceId`      | string | 可选 | 其数据模型提供求值上下文的界面面 ID。省略时，函数在具有 `{}` 的隔离根上下文中执行。                           |

#### 示例

在渲染器上调用客户端侧 `getDeviceTimezone` 函数：



```json
{
  "version": "1.0",
  "callRendererFunction": {
    "surfaceId": "flight_search",
    "functionCallId": "call_tz_101",
    "callFunction": {
      "@call": "getDeviceTimezone",
      "catalogId": "device:sensors",
      "args": {}
    }
  }
}
```



---

### agentFunctionResponse（仅 v1.0）

`agentFunctionResponse` 消息返回渲染器发送的前一条 [`callAgentFunction`](#callagentfunction-v10-only) 消息的执行结果或结构化错误。

#### 属性

| 属性         | 类型   | 必填    | 描述                                                                                                                        |
| :--------------- | :----- | :---------- | :--------------------------------------------------------------------------------------------------------------------------------- |
| `functionCallId` | string | 是         | 与发起方 `callAgentFunction` 消息匹配的关联标识符。                                                        |
| `value`          | any    | 条件性 | 成功时产生的返回值。`value` 或 `error` 中必须恰好存在一个。                                               |
| `error`          | object | 条件性 | 执行失败时的错误对象，包含必填的 `code`（`string`）和 `message`（`string`）字段。与 `value` 互斥。 |

#### 示例

返回智能体函数调用的行李额度数据：



```json
{
  "version": "1.0",
  "agentFunctionResponse": {
    "functionCallId": "call_baggage_202",
    "value": {
      "allowedBags": 2,
      "maxWeightKg": 23,
      "feePerExtraBag": 75
    }
  }
}
```



---

## 渲染器到智能体的消息

渲染器到智能体的消息报告用户交互、在智能体上调用远程函数，并返回智能体发起的客户端函数调用的结果。

### action

`action` 消息通知智能体用户触发了交互组件上的事件操作（例如点击配置了 `action.event` 的 `Button`）。在派发消息之前，渲染器会基于本地数据模型解析 `action.event.context` 和 `action.event.userMessage` 中的任何数据绑定。在 v1.0 中，`action` 还可以在 `metadata.extensions` 下包含可选的渲染器侧自定义扩展（[`Extensions`](/specification/v1.0/schemas/#common_types.json/$defs/Extensions)）。

#### 属性

| 属性            | 类型   | 必填        | 描述                                                                                                                                          |
| :------------------ | :----- | :-------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------- |
| `name`              | string | 是             | 在组件的 `action.event.name` 上声明的事件名称。                                                                                          |
| `surfaceId`         | string | 是             | 交互来源的界面面 ID。                                                                                                         |
| `sourceComponentId` | string | 是             | 触发该操作的组件 `id`。                                                                                                            || `timestamp`         | string | 是             | ISO 8601 日期时间字符串，指示事件发生的时间。                                                                                        |
| `context`           | object | 是             | 从 `action.event.context` 解析得到的键值字典，其中所有数据绑定均已求值为当前值。                                        |
| `userMessage`       | string | 可选（v1.0） | 从 `action.event.userMessage` 解析得到的人类可读字符串，适合添加到 LLM 对话历史中。                                     |
| `metadata`          | object | 可选（v1.0） | 操作级扩展容器，包含可选的 `extensions`（[`Extensions`](/specification/v1.0/schemas/#common_types.json/$defs/Extensions)）。 |

#### 示例

报告一个带有已解析上下文的 `"select_flight"` 按钮操作：

#### v1.0



```json
{
  "version": "1.0",
  "action": {
    "name": "select_flight",
    "surfaceId": "flight_search",
    "sourceComponentId": "btn_select_lh458",
    "timestamp": "2026-11-02T10:15:30.000Z",
    "userMessage": "Selected flight LH458",
    "context": {
      "flightId": "LH458",
      "price": 680
    }
  }
}
```



#### v0.9.1



```json
{
  "version": "v0.9",
  "action": {
    "name": "select_flight",
    "surfaceId": "flight_search",
    "sourceComponentId": "btn_select_lh458",
    "timestamp": "2026-11-02T10:15:30.000Z",
    "context": {
      "flightId": "LH458",
      "price": 680
    }
  }
}
```



---

### callAgentFunction（仅 v1.0）

`callAgentFunction` 消息是由渲染器发起的 RPC，请求智能体远程执行一个函数（例如，检查实时行李规则或验证后端标识符）。

#### 属性

| 属性         | 类型   | 必需 | 描述                                                                                                                                                       |
| :--------------- | :----- | :------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `surfaceId`      | string | 是      | 调用发起的界面面 ID。                                                                                                                             |
| `functionCallId` | string | 是      | 此调用的唯一关联标识符，原样复制到 [`agentFunctionResponse`](#agentfunctionresponse-v10-only) 中。                                     |
| `callFunction`   | object | 是      | [`FunctionCall`](/specification/v1.0/schemas/#common_types.json/$defs/FunctionCall) 对象，包含必需的 `@call`、可选的 `catalogId` 和可选的 `args`。 |

#### 示例

从渲染器在智能体上调用 `getBaggageAllowance`：



```json
{
  "version": "1.0",
  "callAgentFunction": {
    "surfaceId": "flight_search",
    "functionCallId": "call_baggage_202",
    "callFunction": {
      "@call": "getBaggageAllowance",
      "catalogId": "travel:flights",
      "args": {
        "flightId": "LH458",
        "cabin": "economy"
      }
    }
  }
}
```



---

### rendererFunctionResponse（仅 v1.0）

`rendererFunctionResponse` 消息为前一条 [`callRendererFunction`](#callrendererfunction-v10-only) 消息传递渲染器的返回值或结构化执行错误。

#### 属性

| 属性         | 类型   | 必需    | 描述                                                                                                                        |
| :--------------- | :----- | :---------- | :--------------------------------------------------------------------------------------------------------------------------------- |
| `functionCallId` | string | 是         | 与发起调用的 `callRendererFunction` 消息匹配的关联标识符。                                                     |
| `value`          | any    | 条件性 | 成功时产生的返回值。`value` 或 `error` 必须恰好存在一个。                                               |
| `error`          | object | 条件性 | 执行失败时的错误对象，包含必需的 `code`（`string`）和 `message`（`string`）字段。与 `value` 互斥。 |

#### 示例

为前一条 `callRendererFunction` 调用返回设备时区：



```json
{
  "version": "1.0",
  "rendererFunctionResponse": {
    "functionCallId": "call_tz_101",
    "value": {
      "timeZone": "Europe/Berlin",
      "utcOffsetMinutes": 60
    }
  }
}
```



---

### 元数据

传输元数据允许渲染器将 A2UI 上下文附加到为其他目的发送的出站请求上（例如 A2A 中的用户文本提示或 MCP 中的请求元数据），从渲染器流向智能体。

| 元数据键（v1.0）        | 元数据键（v0.9.1）    | 用途                                                                                       |
| :------------------------- | :----------------------- | :-------------------------------------------------------------------------------------------- |
| `a2uiRendererCapabilities` | `a2uiClientCapabilities` | 声明支持的协议版本、`supportedCatalogIds` 以及可选的 `inlineCatalogs`。 |
| `a2uiRendererDataModel`    | `a2uiClientDataModel`    | 为使用 `sendDataModel: true` 创建的活跃界面面发送完整的本地数据模型。          |

渲染器能力（v1.0 中的 `a2uiRendererCapabilities` / v0.9.1 中的 `a2uiClientCapabilities`）是一种可选机制，松散耦合的系统可以用它来协商在事先未知的情况下可以使用哪些协议版本和组件目录。如果智能体和客户端由同一方拥有，且协议版本和组件目录已事先约定，则可能不需要能力协商。智能体还可以通过 [`agent_capabilities.json`](/specification/v1.0/schemas/#agent_capabilities.json)（v1.0）或 [`server_capabilities.json`](/specification/v0.9.1/schemas/#server_capabilities.json)（v0.9.1）提前声明其静态组件目录支持，例如在 A2A Agent Card 中。

当任何活跃界面面是使用 `sendDataModel: true` 创建的时，渲染器会在发往该智能体的出站消息上附加 `a2uiRendererDataModel`（或 v0.9.1 中的 `a2uiClientDataModel`），以便本地输入状态保持同步，而无需在 `action` 载荷中嵌入完整的数据模型。

#### 示例

将能力和同步的界面面状态附加到出站传输请求：

#### v1.0



```json
{
  "metadata": {
    "a2uiRendererCapabilities": {
      "1.0": {
        "supportedCatalogIds": [
          "https://a2ui.org/specification/v1_0/catalogs/basic/catalog.json",
          "travel:flights"
        ]
      }
    },
    "a2uiRendererDataModel": {
      "version": "1.0",
      "surfaces": {
        "flight_search": {
          "selectedFlight": "LH458",
          "passengers": 2
        }
      }
    }
  }
}
```



#### v0.9.1

[`client_capabilities.json`](/specification/v0.9.1/schemas/#client_capabilities.json) 要求包含 `"v0.9.1"` 条目。`"v0.9"` 条目是可选的，并为仅读取 `"v0.9"` 的智能体重复相同的能力。



```json
{
  "metadata": {
    "a2uiClientCapabilities": {
      "v0.9.1": {
        "supportedCatalogIds": [
          "https://a2ui.org/specification/v0_9/catalogs/basic/catalog.json",
          "travel:flights"
        ]
      },
      "v0.9": {
        "supportedCatalogIds": [
          "https://a2ui.org/specification/v0_9/catalogs/basic/catalog.json",
          "travel:flights"
        ]
      }
    },
    "a2uiClientDataModel": {
      "version": "v0.9",
      "surfaces": {
        "flight_search": {
          "selectedFlight": "LH458",
          "passengers": 2
        }
      }
    }
  }
}
```