# 操作、事件和函数

> 组件操作如何向智能体发送事件或触发函数，以及 A2UI 函数如何在操作、属性绑定、校验检查和智能体请求中工作。

规范 URL：https://a2ui.org/concepts/actions-and-functions/

操作定义了当用户与组件交互时会发生什么，方式是触发一个[事件](#events)或一个[函数](#functions)。事件会提示智能体以 UI 更新作为响应，而函数则在渲染器或智能体上执行特定逻辑。函数也可以在用户操作之外运行，例如属性绑定、校验检查和智能体请求。

## 操作

**操作**是交互式 UI 组件上的交互处理程序属性，例如 [`Button`](/specification/v1.0-basic-catalog-implementation-guide/#basic_catalog.json/components/Button) 上的 `Button.action`，当用户与该组件交互时（例如点击或轻触按钮）运行。

操作决定如何处理用户交互：

- 事件通过发送出站 [`action`](/specification/v1.0/schemas/#renderer_to_agent.json/properties/action) 消息来通知智能体用户意图。当智能体需要决定接下来发生什么并将 UI 或数据更新流式传回客户端时（例如确认订单或预订），使用事件。
- 函数直接调用已注册的组件目录操作，而不启动新的智能体对话轮次。函数可以在渲染器上本地执行（例如使用 [`openUrl`](/specification/v1.0-basic-catalog-implementation-guide/#basic_catalog.json/functions/openUrl) 打开链接），也可以通过 [`callAgentFunction`](/specification/v1.0/schemas/#renderer_to_agent.json/properties/callAgentFunction) 在智能体上远程运行，以执行离散的后端检查（例如验证库存）。

有关操作结构，请参阅协议模式中的 [`Action`](/specification/v1.0/schemas/#common_types.json/$defs/Action)。

| 方面           | 事件                                             | 函数                                                |
| :-------------- | :------------------------------------------------ | :------------------------------------------------------ |
| 操作属性 | `action.event`                                    | `action.functionCall`                                   |
| 用途         | 提示智能体处理意图并更新 UI | 在渲染器或智能体上触发特定逻辑        |
| 触发方式    | 组件操作上的用户手势              | 操作、属性绑定、校验检查或智能体 |
| 运行位置        | 智能体，在收到 `action` 消息之后              | 渲染器，或通过 `callAgentFunction` 在智能体上运行      |
| 智能体轮次      | 启动新的智能体对话轮次              | 运行时不启动智能体轮次                     |
| 结果          | 智能体决定后续步骤并更新 UI       | 类型化返回值，或本地副作用            |

> **注意**

在 v0.9.1（[`Action`](/specification/v0.9.1/schemas/#common_types.json/$defs/Action)）中，`action.event` 不支持 `userMessage`，并且 `action.functionCall` 使用 `"call"` 而不是 `"@call"`，且仅在渲染器上本地执行。

---

## 事件

事件通知智能体用户与组件进行了交互，并提示智能体作出响应。当用户点击或轻触配置了事件的组件（例如“预订航班”按钮）时，客户端向智能体发送 [`action`](/specification/v1.0/schemas/#renderer_to_agent.json/properties/action) 消息。智能体处理该交互，做出任何必要的决策或后端更新，并流式传回更新后的 UI 组件或数据。

在分派事件时，客户端执行以下任务：

1. 读取附加到事件的任何上下文值（例如航班号或所选座位），并针对当前界面面数据模型解析数据绑定。
2. 评估一个可选的人类可读 `userMessage`，描述用户做了什么（例如 `"Confirmed flight reservation for Alex Rosario"`，使用 [`formatString`](/specification/v1.0-basic-catalog-implementation-guide/#basic_catalog.json/functions/formatString) 格式化）。
3. 向智能体发送 [`action`](/specification/v1.0/schemas/#renderer_to_agent.json/properties/action) 消息，其中包含事件名称、源组件、时间戳、已解析的上下文以及可选的用户消息。

如果界面面配置为共享其数据模型，客户端还会将完整的界面面状态附加到出站消息中，以便智能体完全了解用户所看到的内容。有关详细信息，请参阅[数据模型和数据绑定](/concepts/data-binding/#synchronizing-state-back-to-the-agent)。

以下示例展示了一个确认 `Button` 声明，以及用户点击它时渲染器发送的出站 `action` 消息。

#### v1.0

`Button` 组件声明：



```json
{
  "id": "confirm_button",
  "component": "Button",
  "child": "confirm_label",
  "variant": "primary",
  "action": {
    "event": {
      "name": "confirmReservation",
      "userMessage": {
        "@call": "formatString",
        "args": {
          "value": "Confirmed flight reservation for ${/passenger/fullName}"
        }
      },
      "context": {
        "flightNumber": "UA-402",
        "seat": {"@path": "/selection/seatNumber"}
      }
    }
  }
}
```



点击时发送的出站 [`action`](/specification/v1.0/schemas/#renderer_to_agent.json/properties/action) 消息：



```json
{
  "version": "1.0",
  "action": {
    "name": "confirmReservation",
    "surfaceId": "booking_surface",
    "sourceComponentId": "confirm_button",
    "timestamp": "2026-11-02T03:45:00Z",
    "userMessage": "Confirmed flight reservation for Alex Rosario",
    "context": {
      "flightNumber": "UA-402",
      "seat": "14B"
    }
  }
}
```



#### v0.9.1

`Button` 组件声明：



```json
{
  "id": "confirm_button",
  "component": "Button",
  "child": "confirm_label",
  "variant": "primary",
  "action": {
    "event": {
      "name": "confirmReservation",
      "context": {
        "flightNumber": "UA-402",
        "seat": {"path": "/selection/seatNumber"}
      }
    }
  }
}
```



点击时发送的出站 [`action`](/specification/v0.9.1/schemas/#client_to_server.json/properties/action) 消息：



```json
{
  "version": "v0.9",
  "action": {
    "name": "confirmReservation",
    "surfaceId": "booking_surface",
    "sourceComponentId": "confirm_button",
    "timestamp": "2026-11-02T03:45:00Z",
    "context": {
      "flightNumber": "UA-402",
      "seat": "14B"
    }
  }
}
```



> **注意**

在 v0.9.1 中，数据绑定使用 `path` 而不是 `@path`，事件不支持 `userMessage`（所有交互细节必须在 `context` 中提供），并且客户端到服务端的操作消息定义在 [`client_to_server.json`](/specification/v0.9.1/schemas/#client_to_server.json/properties/action) 中。

---

## 函数

函数在客户端或服务端上执行特定逻辑或计算。与启动智能体轮次以生成或更新整个 UI 界面面的事件不同，函数是专注于计算值、校验输入、访问本地状态或触发本地操作的离散操作。每个可用函数都在[组件目录](/concepts/catalogs/)中声明，定义其名称和预期参数。### 函数类型

函数要么在客户端渲染器上本地运行，要么在智能体上远程运行。

在求值函数调用时，客户端会检查该函数是否已在其组件目录中本地注册。如果存在本地实现，客户端会立即运行它，而不发起网络请求。如果该函数未在本地实现，客户端会通过 [`callAgentFunction`](/specification/v1.0/schemas/#renderer_to_agent.json/properties/callAgentFunction) 将调用路由到智能体，并等待响应。

#### 渲染器函数

渲染器函数由客户端渲染器在本地实现，并注册到其组件目录中。渲染器函数的类型包括：

- 验证函数，用于根据约束条件（例如必填字段或电子邮件格式）检查输入值或表单就绪状态。
- 数据转换函数，用于在屏幕上显示值之前格式化数字、日期、货币或字符串，或求值布尔逻辑。
- 本地数据访问函数，用于读取未存储在界面面数据模型中的客户端状态或模板上下文，例如列表模板中某项的位置或设备屏幕尺寸。
- 本地操作函数，用于响应用户手势执行客户端操作，例如在浏览器中打开 URL。

这些示例说明了 [Basic Catalog](/specification/v1.0-basic-catalog-implementation-guide/#2-renderer-side-functions) 中可用的常见函数。有关标准渲染器函数的完整集合，请参阅 [Basic Catalog 函数规范](/specification/v1.0-basic-catalog-implementation-guide/#basic_catalog.json/functions)，或在您自己的组件目录中定义自定义函数。

#### 智能体函数

智能体函数在服务端而非客户端应用程序中运行。它们让 UI 组件能够触发离散的后端操作（例如检查实时库存或验证优惠券代码），而无需启动完整的对话轮次。

当组件调用智能体函数时，会发生以下步骤：

1. 客户端发送一个 [`callAgentFunction`](/specification/v1.0/schemas/#renderer_to_agent.json/properties/callAgentFunction) 请求，其中指明函数名称、其解析后的 `catalogId` 以及其参数。在等待服务端期间，客户端可以显示待处理或加载状态。
2. 服务端执行函数逻辑，并返回一个 [`agentFunctionResponse`](/specification/v1.0/schemas/#agent_to_renderer.json/$defs/AgentFunctionResponseMessage)，其中包含一个 `value` 或一个 `error` 对象。
3. 客户端将返回的 `value` 应用于组件属性、验证检查或操作。如果调用返回错误，属性绑定会解析为 `null` 并报告一条 [`error`](/specification/v1.0/schemas/#renderer_to_agent.json/properties/error) 消息（带有失败 `functionCallId` 的 `code: "EXPRESSION_ERROR"`），验证检查会将组件标记为无效，进行中的组件操作会停止并报告带有 `functionCallId` 的 `EXPRESSION_ERROR`。

以下示例展示了一次用于验证产品库存的出站智能体函数调用：



```json
{
  "version": "1.0",
  "callAgentFunction": {
    "surfaceId": "checkout_surface",
    "functionCallId": "call_inv_check_881",
    "callFunction": {
      "@call": "checkInventory",
      "catalogId": "https://example.com/catalogs/store/v1/catalog.json",
      "args": {
        "sku": "SKU-99201",
        "quantity": 2
      }
    }
  }
}
```



> **注意**

任何未由客户端渲染器在本地实现的函数都会自动路由到智能体。如果渲染器函数名称拼写错误（例如将 `"formatCurrency"` 误写为 `"formatCurrncy"`），客户端会尝试将其作为智能体函数调用，智能体会以未知函数错误进行响应。

### 调用函数

函数可以在四种上下文中被调用：

- 组件操作，当用户点击或轻触配置为直接执行函数的组件时。
- 属性绑定，当组件属性通过函数计算其显示值时。
- 验证检查，当输入字段或按钮在允许用户继续之前求值规则时。
- 智能体请求，当智能体要求客户端在设备上执行本地函数时。

#### 组件操作

组件操作可以直接执行函数，而不是向智能体发送事件。例如，点击此帮助按钮会在浏览器中打开支持 URL，而无需联系智能体：

#### v1.0



```json
{
  "id": "help_link",
  "component": "Button",
  "child": "help_text",
  "variant": "borderless",
  "action": {
    "functionCall": {
      "@call": "openUrl",
      "args": {
        "url": "https://support.example.com/billing"
      }
    }
  }
}
```



#### v0.9.1



```json
{
  "id": "help_link",
  "component": "Button",
  "child": "help_text",
  "variant": "borderless",
  "action": {
    "functionCall": {
      "call": "openUrl",
      "args": {
        "url": "https://support.example.com/billing"
      }
    }
  }
}
```



#### 属性绑定

组件属性可以通过函数调用来计算其值。每当底层绑定数据发生变化时，客户端会自动重新求值该函数。在此示例中，文本组件将订单小计格式化为货币：

#### v1.0



```json
{
  "id": "order_total_text",
  "component": "Text",
  "text": {
    "@call": "formatCurrency",
    "args": {
      "value": {"@path": "/order/subtotal"},
      "currency": "USD"
    }
  }
}
```



#### v0.9.1



```json
{
  "id": "order_total_text",
  "component": "Text",
  "text": {
    "call": "formatCurrency",
    "args": {
      "value": {"path": "/order/subtotal"},
      "currency": "USD"
    }
  }
}
```



#### 验证检查

文本字段和按钮等交互式组件可以定义验证规则。每条规则检查一个条件（例如验证必填字段或检查电子邮件格式），并在检查失败时提供错误消息。对于按钮，任何验证检查失败都会自动禁用该按钮：

#### v1.0



```json
{
  "id": "user_email_input",
  "component": "TextField",
  "label": "Email",
  "value": {"@path": "/formData/email"},
  "@checks": [
    {
      "condition": {
        "@call": "required",
        "args": {"value": {"@path": "/formData/email"}}
      },
      "message": "Email address is required."
    },
    {
      "condition": {
        "@call": "email",
        "args": {"value": {"@path": "/formData/email"}}
      },
      "message": "Enter a valid email address."
    }
  ]
}
```



#### v0.9.1



```json
{
  "id": "user_email_input",
  "component": "TextField",
  "label": "Email",
  "value": {"path": "/formData/email"},
  "checks": [
    {
      "condition": {
        "call": "required",
        "args": {"value": {"path": "/formData/email"}}
      },
      "message": "Email address is required."
    },
    {
      "condition": {
        "call": "email",
        "args": {"value": {"path": "/formData/email"}}
      },
      "message": "Enter a valid email address."
    }
  ]
}
```



#### 智能体请求

智能体还可以通过 [`callRendererFunction`](/specification/v1.0/schemas/#agent_to_renderer.json/$defs/CallRendererFunctionMessage) 请求客户端在本地执行函数，例如查询设备屏幕尺寸。客户端运行本地函数，并始终回复一条 [`rendererFunctionResponse`](/specification/v1.0/schemas/#renderer_to_agent.json/properties/rendererFunctionResponse) 消息，其中包含匹配的 `functionCallId` 以及 `value` 或 `error`（即使函数的返回类型为 `void`）：



```json
{
  "version": "1.0",
  "callRendererFunction": {
    "functionCallId": "hw_screen_001",
    "callFunction": {
      "catalogId": "https://example.com/catalogs/device.json",
      "@call": "getScreenResolution",
      "args": {
        "screenIndex": 0
      }
    }
  }
}
```



### 谁可以调用函数

由于函数可能触发敏感的副作用（例如打开浏览器 URL）或访问设备属性，组件目录中的 [`FunctionDefinition`](/specification/v1.0/schemas/#catalog_definition.json/$defs/FunctionDefinition) 可以控制谁被允许调用它，以及它是否需要直接的用户手势：

- `allowedCallers` 属性将调用方限制为 `"rendererOnly"`（默认值）、`"agentOnly"` 或 `"rendererOrAgent"`。例如，`"rendererOnly"` 函数不能由智能体通过 `callRendererFunction` 远程调用，而 `"agentOnly"` 函数只能由智能体调用，不能用于组件属性或操作。- `requiresUserActivation` 属性（默认值为 `false`，当 `true` 时需要 `allowedCallers: "rendererOnly"`）将执行限制为直接由用户点击或轻触组件操作触发，例如 `openUrl`。这可以防止被动属性绑定、验证检查或传入的智能体消息在用户无意的情况下触发浏览器导航。

> **注意**

在 v0.9.1 中，函数调用使用 `call` 而不是 `@call`，数据绑定使用 `path` 而不是 `@path`。所有函数都在客户端渲染器上本地执行；v0.9.1 不支持远程智能体函数、智能体向渲染器发起的请求或调用方权限设置。