# 生成式用户界面

> 由 AI 生成界面，无需定制工具渲染器

# 生成式用户界面

## 摘要

### 问题

目前，为智能体交互创建自定义界面需要开发者逐一实现工具渲染器，限制了智能体应用的灵活性与适应性。

### 动机

本草案介绍一项支持**生成式用户界面**的 AG-UI 扩展。AI 直接生成界面，开发者无需定制工具渲染器。核心思路是利用现有的客户端工具下发能力，将工具发送给智能体，从而让所有支持 AG-UI 的框架都能使用这项功能。

## 状态

* **状态**：草案
* **作者**：Markus Ecker ([mail@mme.xyz](mailto:mail@mme.xyz))

## 挑战与限制

### 工具描述长度

OpenAI 将工具描述限制在 1024 个字符以内。Gemini 和 Anthropic 没有这项限制。

### 参数的 JSON Schema 约束

各大语言模型提供商对类、嵌套、`$ref` 和 `oneOf` 的支持并不稳定。

### 上下文窗口

向智能体注入庞大的界面描述语言可能降低性能。专门生成界面的智能体通常比同时执行其他任务的智能体表现更好。

## 详细规范

### 两步生成流程

```mermaid theme={null}
flowchart TD
    A[Agent needs UI] --> B["Step 1: <b>What?</b> <br/> Agent calls generateUserInterface <br/>(description, data, output)"]
    B --> C["Step 2: <b>How?</b> <br/> Secondary generator builds actual UI <br/>(JSON Schema, React, etc.)"]
    C --> D[Rendered UI shown to user]
    D --> E[Validated user input returned to Agent]
```

### 第一步：确定生成内容

向智能体注入一个轻量工具。

**工具定义**

* **名称**：`generateUserInterface`
* **参数**
  * **description**：概述所需界面，例如“让用户填写地址的表单”。
  * **data**：预填到生成界面的任意数据。
  * **output**：智能体期望用户提交的数据描述或模式，包括字段、必填或选填、类型和约束。

**工具调用示例**

```json theme={null}
{
  "tool": "generateUserInterface",
  "arguments": {
    "description": "A form that collects a user's shipping address.",
    "data": {
      "firstName": "Ada",
      "lastName": "Lovelace",
      "city": "London"
    },
    "output": {
      "type": "object",
      "required": [
        "firstName",
        "lastName",
        "street",
        "city",
        "postalCode",
        "country"
      ],
      "properties": {
        "firstName": { "type": "string", "title": "First Name" },
        "lastName": { "type": "string", "title": "Last Name" },
        "street": { "type": "string", "title": "Street Address" },
        "city": { "type": "string", "title": "City" },
        "postalCode": { "type": "string", "title": "Postal Code" },
        "country": {
          "type": "string",
          "title": "Country",
          "enum": ["GB", "US", "DE", "AT"]
        }
      }
    }
  }
}
```

### 第二步：确定生成方式

将界面生成任务委派给另一个大语言模型或智能体。

* CopilotKit 用户保留控制权，可以自行编写生成器、添加自定义库和补充提示词等。
* 工具被调用时，第二个模型根据 `description`、`data` 和 `output` 生成界面。
* 该模型专注于生成界面，尽量保证还原度与一致性。
* 可以按需切换生成方式，如 JSON、HTML 或其他可渲染格式。
* 界面格式描述不受结构或长度限制，可以表达任意复杂的规范。

## 实现示例

### UISchemaGenerator 输出示例

```json theme={null}
{
  "jsonSchema": {
    "title": "Shipping Address",
    "type": "object",
    "required": [
      "firstName",
      "lastName",
      "street",
      "city",
      "postalCode",
      "country"
    ],
    "properties": {
      "firstName": { "type": "string", "title": "First name" },
      "lastName": { "type": "string", "title": "Last name" },
      "street": { "type": "string", "title": "Street address" },
      "city": { "type": "string", "title": "City" },
      "postalCode": { "type": "string", "title": "Postal code" },
      "country": {
        "type": "string",
        "title": "Country",
        "enum": ["GB", "US", "DE", "AT"]
      }
    }
  },
  "uiSchema": {
    "type": "VerticalLayout",
    "elements": [
      {
        "type": "Group",
        "label": "Personal Information",
        "elements": [
          { "type": "Control", "scope": "#/properties/firstName" },
          { "type": "Control", "scope": "#/properties/lastName" }
        ]
      },
      {
        "type": "Group",
        "label": "Address",
        "elements": [
          { "type": "Control", "scope": "#/properties/street" },
          { "type": "Control", "scope": "#/properties/city" },
          { "type": "Control", "scope": "#/properties/postalCode" },
          { "type": "Control", "scope": "#/properties/country" }
        ]
      }
    ]
  },
  "initialData": {
    "firstName": "Ada",
    "lastName": "Lovelace",
    "city": "London",
    "country": "GB"
  }
}
```

### ReactFormHookGenerator 输出示例

```tsx theme={null}
import React from "react"
import { useForm } from "react-hook-form"
import { z } from "zod"
import { zodResolver } from "@hookform/resolvers/zod"

// ----- Schema (contract) -----
const AddressSchema = z.object({
  firstName: z.string().min(1, "Required"),
  lastName: z.string().min(1, "Required"),
  street: z.string().min(1, "Required"),
  city: z.string().min(1, "Required"),
  postalCode: z.string().regex(/^[A-Za-z0-9\\-\\s]{3,10}$/, "3–10 chars"),
  country: z.enum(["GB", "US", "DE", "AT", "FR", "IT", "ES"]),
})
export type Address = z.infer<typeof AddressSchema>

type Props = {
  initialData?: Partial<Address>
  meta?: { title?: string; submitLabel?: string }
  respond: (data: Address) => void // <-- called on successful submit
}

const COUNTRIES: Address["country"][] = [
  "GB",
  "US",
  "DE",
  "AT",
  "FR",
  "IT",
  "ES",
]

export default function AddressForm({ initialData, meta, respond }: Props) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<Address>({
    resolver: zodResolver(AddressSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      street: "",
      city: "",
      postalCode: "",
      country: "GB",
      ...initialData,
    },
  })

  const onSubmit = (data: Address) => {
    // Guaranteed to match AddressSchema
    respond(data)
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      {meta?.title && <h2>{meta.title}</h2>}

      {/* Section: Personal Information */}
      <fieldset>
        <legend>Personal Information</legend>

        <div>
          <label>First name</label>
          <input {...register("firstName")} placeholder="Ada" autoFocus />
          {errors.firstName && <small>{errors.firstName.message}</small>}
        </div>

        <div>
          <label>Last name</label>
          <input {...register("lastName")} placeholder="Lovelace" />
          {errors.lastName && <small>{errors.lastName.message}</small>}
        </div>
      </fieldset>

      {/* Section: Address */}
      <fieldset>
        <legend>Address</legend>

        <div>
          <label>Street address</label>
          <input {...register("street")} />
          {errors.street && <small>{errors.street.message}</small>}
        </div>

        <div>
          <label>City</label>
          <input {...register("city")} />
          {errors.city && <small>{errors.city.message}</small>}
        </div>

        <div>
          <label>Postal code</label>
          <input {...register("postalCode")} />
          {errors.postalCode && <small>{errors.postalCode.message}</small>}
        </div>

        <div>
          <label>Country</label>
          <select {...register("country")}>
            {COUNTRIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          {errors.country && <small>{errors.country.message}</small>}
        </div>
      </fieldset>

      <div>
        <button type="submit">{meta?.submitLabel ?? "Submit"}</button>
      </div>
    </form>
  )
}
```

## 实现注意事项

### 客户端 SDK 变更

TypeScript SDK 新增以下内容。

* 新的 `generateUserInterface` 工具类型
* 支持插拔的界面生成器注册表
* 用于验证生成的界面模式的校验层
* 处理用户提交数据的响应处理器

Python SDK 新增以下内容。

* 支持调用界面生成工具
* 模式校验工具
* 界面定义序列化

### 对集成的影响

* 所有 AG-UI 集成无需修改即可使用该能力。
* 框架发出标准工具调用，客户端负责生成界面。
* 向后兼容现有基于工具的界面方案。

## 应用场景

### 动态表单

智能体根据对话上下文即时生成表单，无需预定义模式。

### 数据可视化

根据讨论的数据生成合适的图形、图表或表格。

### 交互式工作流

按用户需求创建多步向导或引导式流程。

### 自适应界面

根据用户偏好或设备能力生成不同的界面布局。

## 测试策略

* 工具注入与调用的单元测试
* 多种界面生成器的集成测试
* 展示各类界面的端到端测试
* 对比单步生成和两步生成的性能基准测试
* 跨提供商兼容性测试

## 参考资料

* [AG-UI 工具文档](https://docs.ag-ui.com/concepts/tools.md)
* [JSON Schema](https://json-schema.org/)
* [React Hook Form](https://react-hook-form.com/)
* [JSON Forms](https://jsonforms.io/)


原文由开发者文档平台 [Mintlify](https://mintlify.com) 构建和托管。
