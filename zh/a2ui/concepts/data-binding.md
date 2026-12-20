# 数据模型与数据绑定

> 了解 A2UI 如何将界面面 UI 结构与响应式 JSON 状态分离，从而实现动态显示绑定、双向输入绑定、动态列表模板以及状态同步回智能体。

规范 URL：https://a2ui.org/concepts/data-binding/

A2UI 通过为每个界面面提供隔离的 JSON 数据模型，并将组件绑定到该模型中的路径，从而将 UI 组件结构与运行时数据分离。

组件使用 [RFC 6901 JSON Pointer](https://datatracker.ietf.org/doc/html/rfc6901)（例如 `/reservation/destination` 或 `/reservation/guestEmail`）引用数据模型中的位置。当智能体或用户更新数据模型中的某个路径时，只有绑定到该路径的组件会更新。

下图展示了界面面数据模型和组件绑定如何生成渲染后的 UI。左侧，界面面数据模型以 JSON 存储预订状态，组件定义绑定到诸如 `/reservation/destination` 和 `/reservation/guestEmail` 的路径。右侧，应用程序窗口渲染生成的界面：显示目的地的标题、双向绑定到宾客邮箱的可编辑文本字段，以及确认按钮。

---

## 填充数据模型

每个界面面维护自己的 JSON 数据模型。在 v1.0 中，你可以在发送 [`createSurface`](/specification/v1.0/schemas/#agent_to_renderer.json/$defs/CreateSurfaceMessage) 时内联提供初始 `dataModel` 对象，也可以随时通过发送 [`updateDataModel`](/specification/v1.0/schemas/#agent_to_renderer.json/$defs/UpdateDataModelMessage) 消息来填充和更新数据模型（在 v0.9.1 中，数据始终在创建界面面后通过 [`updateDataModel`](/specification/v0.9.1/schemas/#server_to_client.json/$defs/UpdateDataModelMessage) 发送）。

当渲染器收到 `updateDataModel` 消息时，它会在目标 JSON Pointer `path` 处应用 upsert 语义。如果该路径尚不存在，渲染器会创建任何缺失的中间对象并插入该值；如果该路径已存在，渲染器会替换该路径处的值。省略 `path`（或将其设置为 `"/"`）会替换该界面面的整个根数据模型。要删除 `path` 处的键，在 v1.0 中设置 `"value": null`，或在 v0.9.1 中省略 `value` 属性。

#### v1.0



```json
{
  "version": "1.0",
  "updateDataModel": {
    "surfaceId": "booking",
    "path": "/reservation/destination",
    "value": "Kyoto, Japan"
  }
}
```



#### v0.9.1



```json
{
  "version": "v0.9",
  "updateDataModel": {
    "surfaceId": "booking",
    "path": "/reservation/destination",
    "value": "Kyoto, Japan"
  }
}
```



由于 `updateDataModel` 与组件布局消息（[`updateComponents`](/specification/v1.0/schemas/#agent_to_renderer.json/$defs/UpdateComponentsMessage)）分离，数据模型可以在生成过程中由语言模型直接更新，也可以由智能体侧的确定性代码更新（例如工具处理程序或后端服务将数据库记录或 API 响应直接注入界面面，而无需经过模型）。

---

## 绑定到数据模型

UI 组件可以绑定到界面面数据模型中的路径，以便显示和更新数据。类型为动态值的组件属性（例如 [`DynamicString`](/specification/v1.0/schemas/#common_types.json/$defs/DynamicString)、[`DynamicNumber`](/specification/v1.0/schemas/#common_types.json/$defs/DynamicNumber)、[`DynamicBoolean`](/specification/v1.0/schemas/#common_types.json/$defs/DynamicBoolean)、[`DynamicStringList`](/specification/v1.0/schemas/#common_types.json/$defs/DynamicStringList) 或 [`DynamicValue`](/specification/v1.0/schemas/#common_types.json/$defs/DynamicValue)）接受静态字面值或 [`DataBinding`](/specification/v1.0/schemas/#common_types.json/$defs/DataBinding) 对象（v1.0 中为 `{"@path": "/path"}`，v0.9.1 中为 `{"path": "/path"}`）。动态属性还可以求值函数，相关内容在[操作与函数](/concepts/actions-and-functions/)中介绍。

### 将数据读取为动态值

要显示数据模型中的值，请将组件的动态属性绑定到 JSON Pointer 路径。每当该路径处的值被填充或更新时，组件会自动更新：

#### v1.0



```json
{
  "id": "destinationText",
  "component": "Text",
  "text": {"@path": "/reservation/destination"}
}
```



#### v0.9.1



```json
{
  "id": "destinationText",
  "component": "Text",
  "text": {"path": "/reservation/destination"}
}
```



### 双向绑定到动态值

交互式输入组件（例如 `TextField`、`CheckBox` 或 `Slider`）将其 `value` 属性绑定到数据模型中的路径。这会创建双向绑定：输入控件显示该路径处的当前值，并且当用户输入或切换控件时，渲染器会立即更新本地数据模型中的该路径：

#### v1.0



```json
{
  "id": "emailInput",
  "component": "TextField",
  "label": "Guest Email",
  "value": {"@path": "/reservation/guestEmail"}
}
```



#### v0.9.1



```json
{
  "id": "emailInput",
  "component": "TextField",
  "label": "Guest Email",
  "value": {"path": "/reservation/guestEmail"}
}
```



### 在事件中引用数据模型

组件事件（[`action.event`](/specification/v1.0/schemas/#common_types.json/$defs/Action)）可以在其 `context` 对象中包含数据模型引用。当用户触发事件时（例如，点击按钮提交表单），渲染器会针对本地数据模型解析每个路径，并在出站的 [`action`](/specification/v1.0/schemas/#renderer_to_agent.json/properties/action) 消息中发送当前值：

#### v1.0



```json
{
  "id": "submitButton",
  "component": "Button",
  "child": "submitLabel",
  "action": {
    "event": {
      "name": "submit_reservation",
      "context": {
        "email": {"@path": "/reservation/guestEmail"}
      }
    }
  }
}
```



#### v0.9.1



```json
{
  "id": "submitButton",
  "component": "Button",
  "child": "submitLabel",
  "action": {
    "event": {
      "name": "submit_reservation",
      "context": {
        "email": {"path": "/reservation/guestEmail"}
      }
    }
  }
}
```



### 显示动态数据列表

其 `children` 属性使用 [`ChildList`](/specification/v1.0/schemas/#common_types.json/$defs/ChildList) 的容器组件（例如 `Column`、`Row` 或 `List`）可以接受静态的子组件 ID 数组（`["item1", "item2"]`），也可以使用带有 `path` 和 `componentId` 的模板对象从数据模型中的列表动态生成子组件（`ChildList` 在 v1.0 和 v0.9.1 中都使用属性名 `"path"`）。

当容器绑定到列表路径（例如 `"/guests"`）时，渲染器会为数组中的每个项重复一次模板组件，并为该项创建本地数据作用域：

1. **本地数据模型路径**省略前导斜杠（例如 v1.0 中的 `{"@path": "name"}`，或 v0.9.1 中的 `{"path": "name"}`），并相对于当前列表项解析。对于 `"/guests"` 中的第一项，`"name"` 解析为 `"/guests/0/name"`；对于第二项，它解析为 `"/guests/1/name"`。
2. **根数据模型路径**以斜杠开头（例如 `{"@path": "/reservation/destination"}`），并且始终从界面面数据模型的根解析，即使在列表模板内部也是如此。
3. 在 v1.0 中，**`@index` 系统函数**（`{"@call": "@index"}`，带可选的 `"args": {"offset": 1}`）返回列表模板内当前项的从 0 开始的索引。

以下示例在数据模型中填充一个 `/guests` 列表，并使用 `Column` 模板渲染每位宾客的 `name`：

#### v1.0



```json
[
  {
    "version": "1.0",
    "updateDataModel": {
      "surfaceId": "booking",
      "path": "/guests",
      "value": [{"name": "Alex Rivera"}, {"name": "Sam Taylor"}]
    }
  },
  {
    "version": "1.0",
    "updateComponents": {
      "surfaceId": "booking",
      "components": [
        {
          "id": "root",
          "component": "Column",
          "children": {
            "path": "/guests",
            "componentId": "guestRow"
          }
        },
        {
          "id": "guestRow",
          "component": "Text",
          "text": {"@path": "name"}
        }
      ]
    }
  }
]
```#### v0.9.1



```json
[
  {
    "version": "v0.9",
    "updateDataModel": {
      "surfaceId": "booking",
      "path": "/guests",
      "value": [{"name": "Alex Rivera"}, {"name": "Sam Taylor"}]
    }
  },
  {
    "version": "v0.9",
    "updateComponents": {
      "surfaceId": "booking",
      "components": [
        {
          "id": "root",
          "component": "Column",
          "children": {
            "path": "/guests",
            "componentId": "guestRow"
          }
        },
        {
          "id": "guestRow",
          "component": "Text",
          "text": {"path": "name"}
        }
      ]
    }
  }
]
```



下图展示了 `/guests` 数组和 `guestRow` 模板如何展开为渲染后的列表 UI。左侧，`/guests` 数组包含两个对象，`guestRow` 将其文本绑定到本地路径 `"name"`。右侧，应用程序窗口渲染两个列表项，分别由 `/guests/0/name` 和 `/guests/1/name` 解析得到。

---

## 将状态同步回智能体

当用户编辑输入组件时，双向绑定会在客户端本地更新界面面数据模型，而不会将每次击键都通过网络流式传输。要将数据模型状态同步回智能体，尤其是输入组件更新的值，可以根据数据的处理方式使用三种机制。

### 事件

在 `action.event.context` 中包含数据模型引用，以便在用户触发 [`action`](/specification/v1.0/schemas/#renderer_to_agent.json/properties/action) 事件时发送特定值（例如表单字段）。当用户点击前面展示的 `submitButton` 组件时，渲染器会针对本地数据模型解析每个绑定路径，并将解析后的 `action` 消息发送给智能体。当你希望将数据模型状态发送给智能体进行推理和处理时，这是最佳选择：

#### v1.0



```json
{
  "version": "1.0",
  "action": {
    "name": "submit_reservation",
    "surfaceId": "booking",
    "sourceComponentId": "submitButton",
    "timestamp": "2026-03-15T14:30:00Z",
    "context": {
      "email": "alex@example.com"
    }
  }
}
```



#### v0.9.1



```json
{
  "version": "v0.9",
  "action": {
    "name": "submit_reservation",
    "surfaceId": "booking",
    "sourceComponentId": "submitButton",
    "timestamp": "2026-03-15T14:30:00Z",
    "context": {
      "email": "alex@example.com"
    }
  }
}
```



### 智能体函数

在 v1.0 中，诸如提交按钮之类的交互组件可以使用 `action.functionCall` 触发智能体侧的函数（`callAgentFunction`），其参数绑定到数据模型中的路径。当你希望将数据模型状态直接发送给智能体侧的程序化代码时，这是最佳选择：

#### v1.0



```json
{
  "id": "saveButton",
  "component": "Button",
  "child": "saveLabel",
  "action": {
    "functionCall": {
      "@call": "saveReservation",
      "args": {
        "email": {"@path": "/reservation/guestEmail"}
      }
    }
  }
}
```



#### v0.9.1

智能体侧函数是在 v1.0 中引入的。在 v0.9.1 中，请改为在 `action.event.context` 中传递绑定的数据模型路径：



```json
{
  "id": "saveButton",
  "component": "Button",
  "child": "saveLabel",
  "action": {
    "event": {
      "name": "save_reservation",
      "context": {
        "email": {"path": "/reservation/guestEmail"}
      }
    }
  }
}
```



### `sendDataModel: true`

在 [`createSurface`](/specification/v1.0/schemas/#agent_to_renderer.json/$defs/CreateSurfaceMessage) 消息中设置 `"sendDataModel": true`，以指示渲染器将完整的界面面数据模型附加到每条出站消息的传输元数据中（v1.0 中为 `a2uiRendererDataModel`，v0.9.1 中为 `a2uiClientDataModel`，结构为 `{"version": "1.0", "surfaces": {"booking": {...}}}`）。当你希望将完整的界面面状态作为智能体的上下文进行同步时，这是最佳选择：

#### v1.0



```json
{
  "version": "1.0",
  "createSurface": {
    "surfaceId": "booking",
    "catalogId": "https://a2ui.org/specification/v1_0/catalogs/basic/catalog.json",
    "sendDataModel": true
  }
}
```



#### v0.9.1



```json
{
  "version": "v0.9",
  "createSurface": {
    "surfaceId": "booking",
    "catalogId": "https://a2ui.org/specification/v0_9/catalogs/basic/catalog.json",
    "sendDataModel": true
  }
}
```



---

## 跨 SDK 访问数据模型

每个 Core SDK 都在界面面模型上提供一个 `dataModel` 接口，用于按 JSON Pointer 路径读取值：

#### TypeScript



```typescript
const surface = processor.model.getSurface('booking');
const email = surface?.dataModel.get('/reservation/guestEmail');
```



#### Python



```python
surface = processor.model.get_surface("booking")
email = surface.data_model.get("/reservation/guestEmail") if surface else None
```



#### Dart



```dart
final surface = processor.model.getSurface('booking');
final email = surface?.dataModel.get('/reservation/guestEmail');
```



#### Swift



```swift
let surface = processor.surfaceGroupModel["booking"]
let email = surface?.dataModel.get("/reservation/guestEmail")
```



#### Kotlin



```kotlin
import androidx.a2ui.engine.model.A2uiCoreSurfaceModel
import androidx.a2ui.model.protocol.A2uiDataPath

// Accessing the data model directly requires the androidx.a2ui:a2ui-engine
// dependency (which provides A2uiCoreSurfaceModel and A2uiCoreDataModel).
// Surface instances emitted by A2uiMessageProcessor implement A2uiCoreSurfaceModel:
val surface =
    processor.activeSurfaces.value.firstOrNull { it.id == "booking" } as? A2uiCoreSurfaceModel
val email = surface?.dataModel?.get(A2uiDataPath("/reservation/guestEmail"))
```