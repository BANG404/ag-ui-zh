# 类型

> 智能体与用户交互协议 SDK 的核心类型参考

# 核心类型

智能体与用户交互协议 SDK 建立在一组核心类型之上。这些类型表示整个系统使用的基本结构。本页介绍这些类型及其属性。

## RunAgentInput

运行智能体的输入参数。在 HTTP API 中，它是 `POST` 请求的正文。

`tools` 包含客户端为本次运行提供的工具。后端定义的工具应保留在后端智能体或框架配置中，可通过智能体能力单独声明。

```typescript theme={null}
type RunAgentInput = {
  threadId: string
  runId: string
  parentRunId?: string
  state?: any // absent means "no state"; a bare null is read as absent
  messages: Message[]
  tools: Tool[]
  context: Context[]
  forwardedProps: any
  resume?: ResumeEntry[]
}
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `threadId` | `string` | 会话线程 ID |
| `runId` | `string` | 当前运行 ID |
| `parentRunId` | `string (optional)` | 发起本次运行的上级运行 ID |
| `state` | `any (optional)` | 智能体当前状态。缺省表示“无状态”，单独的 `null` 也会被视为缺省 |
| `messages` | `Message[]` | 会话消息数组 |
| `tools` | `Tool[]` | 客户端为本次运行提供的可用工具 |
| `context` | `Context[]` | 提供给智能体的上下文对象数组 |
| `forwardedProps` | `any` | 转发给智能体的附加属性 |
| `resume` | `ResumeEntry[] (optional)` | 逐个中断的响应，用于恢复以中断结果结束的运行 |

## ResumeEntry

`RunAgentInput.resume` 中对上次运行某个中断的单条响应。完整的恢复契约见[中断](https://docs.ag-ui.com/concepts/interrupts.md#resuming-a-run)。

```typescript theme={null}
type ResumeEntry = {
  interruptId: string
  status: "resolved" | "cancelled"
  payload?: any
  metadata?: Record<string, any>
}
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `interruptId` | `string` | 此条目响应的中断 ID |
| `status` | `"resolved" \| "cancelled"` | 用户已响应还是放弃中断 |
| `payload` | `any (optional)` | 响应本身，按中断的 `responseSchema` 验证 |
| `metadata` | `Record<string, any> (optional)` | 响应的封装数据，如签名和路由键，不包含答案本身 |

`metadata` 遵循协议其他元数据的约定。键名不限，值可为任意 JSON 值，包括 `null`。整体可缺省或为对象，但不能为 `null`。`ag-ui` 为保留键。恢复条目是请求字段，不接收合并内容，详见[元数据](https://docs.ag-ui.com/concepts/metadata.md#resume-entries)。

## 消息类型

SDK 提供多种消息类型，表示系统中的不同消息。

> [!NOTE]
>
> 每种消息类型都带有可选的 `metadata` 对象
> （`Record<string, any>`），`ToolCall` 也一样。为简洁起见，
> 下方各类型的表格均省略这两处字段。
> 它的键名不限，值可为任意 JSON 值，包括 `null`。
> 对象本身可以缺省，但不能为 `null`。`ag-ui` 键
> 保留给 AG-UI 自用。根据事件构建消息时，
> 元数据会逐步累积。合并规则见[元数据](https://docs.ag-ui.com/concepts/metadata.md)。

### 角色

表示消息发送者可选的角色。

```typescript theme={null}
type Role =
  | "developer"
  | "system"
  | "assistant"
  | "user"
  | "tool"
  | "activity"
  | "reasoning"
```

### DeveloperMessage

表示来自开发者的消息。

```typescript theme={null}
type DeveloperMessage = {
  id: string
  role: "developer"
  content: string
  name?: string
}
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `id` | `string` | 消息的唯一标识符 |
| `role` | `"developer"` | 消息发送者角色，固定为 "developer" |
| `content` | `string` | 消息的文本内容（必填） |
| `name` | `string` | 可选的发送者名称 |

### SystemMessage

表示系统消息。

```typescript theme={null}
type SystemMessage = {
  id: string
  role: "system"
  content: string
  name?: string
}
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `id` | `string` | 消息的唯一标识符 |
| `role` | `"system"` | 消息发送者角色，固定为 "system" |
| `content` | `string` | 消息的文本内容（必填） |
| `name` | `string` | 可选的发送者名称 |

### AssistantMessage

表示来自助手的消息。

```typescript theme={null}
type AssistantMessage = {
  id: string
  role: "assistant"
  content?: string
  name?: string
  toolCalls?: ToolCall[]
}
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `id` | `string` | 消息的唯一标识符 |
| `role` | `"assistant"` | 消息发送者角色，固定为 "assistant" |
| `content` | `string`（可选） | 消息的文本内容 |
| `name` | `string`（可选） | 发送者名称 |
| `toolCalls` | `ToolCall[]`（可选） | 此消息发起的工具调用 |

### UserMessage

表示来自用户的消息。

```typescript theme={null}
type UserMessage = {
  id: string
  role: "user"
  content: string | ContentPart[]
  name?: string
}
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `id` | `string` | 消息的唯一标识符 |
| `role` | `"user"` | 消息发送者角色，固定为 "user" |
| `content` | `string \| ContentPart[]` | 纯文本或有序的多模态内容片段数组 |
| `name` | `string` | 可选的发送者名称 |

### ContentPart

受支持内容片段的联合类型。`UserMessage` 和 `ToolMessage` 使用相同的片段，工具结果可以是字符串或片段列表。每个片段都可携带可选的 `id`。`metadata` 不受限制，文本搜索结果在此保存来源和标题。

```typescript theme={null}
type ContentPart = TextPart | ImagePart | AudioPart | VideoPart | DocumentPart
```

### PartSource

```typescript theme={null}
type PartSource = DataSource | UrlSource | FileSource

type DataSource = {
  type: "data"
  value: string
  mimeType: string
}

type UrlSource = {
  type: "url"
  value: string
  mimeType?: string
}

type FileSource = {
  type: "file"
  value: string // the handle, exactly as the provider issued it
  provider?: string // who issued it, e.g. "openai", "anthropic", "google"
  mimeType?: string
}
```

`FileSource` 指向已存放在模型提供商处的字节数据，例如 OpenAI 或 Anthropic 文件 ID、Gemini 文件 URI。系统不会拉取数据，`value` 是不透明值。智能体会将它交给对应提供商或丢弃该片段，绝不会将它视为 URL。

### TextPart

```typescript theme={null}
type TextPart = {
  type: "text"
  id?: string
  text: string
  metadata?: unknown
}
```

### ImagePart

```typescript theme={null}
type ImagePart = {
  type: "image"
  id?: string
  source: PartSource
  metadata?: unknown
}
```

### AudioPart

```typescript theme={null}
type AudioPart = {
  type: "audio"
  id?: string
  source: PartSource
  metadata?: unknown
}
```

### VideoPart

```typescript theme={null}
type VideoPart = {
  type: "video"
  id?: string
  source: PartSource
  metadata?: unknown
}
```

### DocumentPart

```typescript theme={null}
type DocumentPart = {
  type: "document"
  id?: string
  source: PartSource
  metadata?: unknown
}
```

### ToolMessage

表示来自工具的消息。

```typescript theme={null}
type ToolMessage = {
  id: string
  content: string | ContentPart[]
  role: "tool"
  toolCallId: string
  error?: string
  encryptedValue?: string
}
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `id` | `string` | 消息的唯一标识符 |
| `content` | `string` | 消息的文本内容 |
| `role` | `"tool"` | 消息发送者角色，固定为 "tool" |
| `toolCallId` | `string` | 此消息响应的工具调用 ID |
| `error` | `string`（可选） | 工具调用失败时的错误消息 |
| `encryptedValue` | `string`（可选） | 通过签名附加的可选加密值 |

### ActivityMessage

表示在聊天消息之间发出的结构化活动进度。

```typescript theme={null}
type ActivityMessage = {
  id: string
  role: "activity"
  activityType: string
  content: Record<string, any>
}
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `id` | `string` | 活动消息的唯一标识符 |
| `role` | `"activity"` | 用于标识活动消息的固定判别值 |
| `activityType` | `string` | 用于选择渲染器的活动判别值 |
| `content` | `Record<string, any>` | 表示活动状态的结构化数据 |

### ReasoningMessage

表示智能体内部思考过程中的推理或思考消息。

```typescript theme={null}
type ReasoningMessage = {
  id: string
  role: "reasoning"
  content: string
  encryptedValue?: string
}
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `id` | `string` | 推理消息的唯一标识符 |
| `role` | `"reasoning"` | 用于标识推理角色的固定判别值 |
| `content` | `string` | 推理或思考内容 |
| `encryptedValue` | `string`（可选） | 通过签名附加的可选加密值 |

### 消息

联合类型，表示系统中的任意一种消息。

```typescript theme={null}
type Message =
  | DeveloperMessage
  | SystemMessage
  | AssistantMessage
  | UserMessage
  | ToolMessage
  | ActivityMessage
  | ReasoningMessage
```

### ToolCall

表示智能体发起的工具调用。

```typescript theme={null}
type ToolCall = {
  id: string
  type: "function"
  function: FunctionCall
  encryptedValue?: string
}
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `id` | `string` | 工具调用的唯一标识符 |
| `type` | `"function"` | 工具调用类型，始终为 "function" |
| `function` | `FunctionCall` | 被调用函数的详细信息 |
| `encryptedValue` | `string`（可选） | 通过签名附加的可选加密值 |

#### FunctionCall

表示工具调用中的函数名和参数。

```typescript theme={null}
type FunctionCall = {
  name: string
  arguments: string
}
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `name` | `string` | 要调用的函数名称 |
| `arguments` | `string` | 以 JSON 编码的函数参数字符串 |

## 上下文

表示提供给智能体的一条上下文信息。

```typescript theme={null}
type Context = {
  description: string
  value: string
}
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `description` | `string` | 此上下文含义的说明 |
| `value` | `string` | 实际的上下文值 |

## 工具

定义智能体可以调用的工具。

```typescript theme={null}
type Tool = {
  name: string
  description: string
  parameters: any // JSON Schema
}
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `name` | `string` | 工具名称 |
| `description` | `string` | 工具功能说明 |
| `parameters` | `any` | 定义工具参数的 JSON Schema |

## 状态

表示智能体执行期间的状态。

```typescript theme={null}
type State = any
```

状态类型灵活，可以保存智能体实现所需的任意数据结构。

## AgentCapabilities

`getCapabilities()` 返回的带类型的能力声明。所有字段均可选，智能体仅声明自己支持的能力。

```typescript theme={null}
interface AgentCapabilities {
  identity?: IdentityCapabilities
  transport?: TransportCapabilities
  tools?: ToolsCapabilities
  output?: OutputCapabilities
  state?: StateCapabilities
  multiAgent?: MultiAgentCapabilities
  reasoning?: ReasoningCapabilities
  multimodal?: MultimodalCapabilities
  execution?: ExecutionCapabilities
  humanInTheLoop?: HumanInTheLoopCapabilities
  custom?: Record<string, unknown>
}
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `identity` | `IdentityCapabilities` | 智能体标识和元数据 |
| `transport` | `TransportCapabilities` | 支持的传输机制 |
| `tools` | `ToolsCapabilities` | 智能体提供的工具及工具调用配置 |
| `output` | `OutputCapabilities` | 输出格式支持 |
| `state` | `StateCapabilities` | 状态与记忆管理 |
| `multiAgent` | `MultiAgentCapabilities` | 多智能体协作 |
| `reasoning` | `ReasoningCapabilities` | 推理和思考支持 |
| `multimodal` | `MultimodalCapabilities` | 多模态输入和输出支持 |
| `execution` | `ExecutionCapabilities` | 执行控制与限制 |
| `humanInTheLoop` | `HumanInTheLoopCapabilities` | 人工参与支持 |
| `custom` | `Record<string, unknown>` | 集成专属能力 |

完整的分类类型定义和使用模式见[能力](https://docs.ag-ui.com/concepts/capabilities.md)。


本文档使用开发者文档平台 [Mintlify](https://mintlify.com) 构建和托管。