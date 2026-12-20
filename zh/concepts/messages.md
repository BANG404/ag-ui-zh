# 消息

> 了解 AG-UI 中的消息结构与通信

# 消息

消息是 AG-UI 协议通信的基础，记录用户与 AI 智能体之间的对话历史，并为使用不同底层 AI 服务的系统提供标准化的信息交换方式。

## 消息结构

AG-UI 消息采用与厂商无关的统一格式，兼容不同的 AI 提供商。应用可以切换 OpenAI、Anthropic 或自定义模型等 AI 服务，无需修改客户端实现。

基本消息结构如下。

```typescript theme={null}
interface BaseMessage {
  id: string // Unique identifier for the message
  role: string // The role of the sender (user, assistant, system, tool, reasoning)
  content?: string // Optional text content of the message
  name?: string // Optional name of the sender
  encryptedContent?: string // Optional encrypted content for privacy-preserving state continuity
  metadata?: Record<string, any> // Optional extra information attached to the message
}
```

`role` 判别字段可取 `"user"`、`"assistant"`、`"system"`、`"tool"`、`"developer"`、`"activity"` 或 `"reasoning"`。具体消息类型在此基础上扩展所需字段。

每种消息都带有 `metadata`，这是一个允许自定义键的可选对象，在事件构建消息时逐步累积。工具调用拥有各自的元数据。具体规则见[元数据](https://docs.ag-ui.com/concepts/metadata.md)。

> `encryptedContent` 字段支持保护隐私的工作流，让
> 推理链等敏感内容可以跨轮次传递，
> 同时不暴露原始内容。这对满足零数据
> 保留（ZDR）合规要求和 `store:false` 场景尤其有用。

## 消息类型

AG-UI 支持多种消息类型，适应对话中的不同参与者。

### 用户消息

最终用户发送给智能体的消息。

```typescript theme={null}
interface UserMessage {
  id: string
  role: "user"
  content: string | ContentPart[] // Text or multimodal input from the user
  name?: string // Optional user identifier
}

type ContentPart =
  | TextPart
  | ImagePart
  | AudioPart
  | VideoPart
  | DocumentPart

interface DataSource {
  type: "data"
  value: string
  mimeType: string
}

interface UrlSource {
  type: "url"
  value: string
  mimeType?: string
}

interface FileSource {
  type: "file"
  value: string // a handle the provider issued; opaque, never fetched
  provider?: string // who issued it, e.g. "openai"
  mimeType?: string
}

type PartSource = DataSource | UrlSource | FileSource

interface TextPart {
  type: "text"
  text: string
}

interface ImagePart {
  type: "image"
  source: PartSource
  metadata?: Record<string, unknown>
}

interface AudioPart {
  type: "audio"
  source: PartSource
  metadata?: Record<string, unknown>
}

interface VideoPart {
  type: "video"
  source: PartSource
  metadata?: Record<string, unknown>
}

interface DocumentPart {
  type: "document"
  source: PartSource
  metadata?: Record<string, unknown>
}
```

> Python 中原有的 `BinaryInputContent` 模型已经弃用，
> 为保持兼容暂时仍可使用。

此结构兼容传统纯文本输入，也支持在同一条消息中加入图片、音频片段或上传的文件等丰富内容。

### 助手消息

AI 助手发送给用户的消息。

```typescript theme={null}
interface AssistantMessage {
  id: string
  role: "assistant"
  content?: string // Text response from the assistant (optional if using tool calls)
  name?: string // Optional assistant identifier
  toolCalls?: ToolCall[] // Optional tool calls made by the assistant
  encryptedContent?: string // Optional encrypted content for state continuity
}
```

### 系统消息

提供给智能体的指令或上下文。

```typescript theme={null}
interface SystemMessage {
  id: string
  role: "system"
  content: string // Instructions or context for the agent
  name?: string // Optional identifier
}
```

### 工具消息

工具执行结果。

```typescript theme={null}
interface ToolMessage {
  id: string
  role: "tool"
  content: string // Result from the tool execution
  toolCallId: string // ID of the tool call this message responds to
  error?: string // Optional error message if the tool execution failed
  encryptedValue?: string // Optional encrypted reasoning for state continuity
}
```

要点

* `toolCallId` 将结果关联到原始工具调用
* 使用 `error` 标示工具执行失败
* 使用 `encryptedValue` 附加加密思维链，记录智能体如何解读或处理工具结果

### 活动消息

只存在于前端的结构化界面消息，用于展示进度、状态或任何不应发送给模型的自定义视觉元素。

```typescript theme={null}
interface ActivityMessage {
  id: string
  role: "activity"
  activityType: string // e.g. "PLAN", "SEARCH", "SCRAPE"
  content: Record<string, any> // Structured payload rendered by the frontend
}
```

要点

* 通过 `ACTIVITY_SNAPSHOT` 和 `ACTIVITY_DELTA` 发送，支持实时更新的界面，例如清单、步骤、搜索进度等。
* **仅限前端。** 始终不会转发给智能体，因此无需过滤，也不会干扰大语言模型。
* **可自定义。** 自行定义 `activityType` 和 `content` 并渲染匹配的界面组件。
* **支持流式更新。** 在耗时操作中持续更新。
* 将自定义事件转换为持久的消息对象，便于保存和恢复。

### 开发者消息

供开发或调试使用的内部消息。

```typescript theme={null}
interface DeveloperMessage {
  id: string
  role: "developer"
  content: string
  name?: string
}
```

### 推理消息

表示智能体内部推理或思维链过程的消息。

```typescript theme={null}
interface ReasoningMessage {
  id: string
  role: "reasoning"
  content: string // Reasoning content (visible to client)
  encryptedValue?: string // Optional encrypted reasoning for state continuity
}
```

> [!TIP]
>
> 推理消息与活动消息用途不同，用来表示智能体
> 内部的思考过程，可以加密以保护隐私，
> 并应在后续轮次回传给智能体进一步处理。

要点

* 通过 `REASONING_MESSAGE_START`、`REASONING_MESSAGE_CONTENT` 和 `REASONING_MESSAGE_END` 事件发送。
* **可见性控制。** 内容可以摘要形式展示给用户，也可完全加密。
* **加密值。** 借助 `REASONING_ENCRYPTED_VALUE` 事件将加密思维链附加到消息或工具调用上，无需暴露内容。
* **状态连续性。** 加密推理项可以跨轮次传递，同时保护原始思维链。
* **隐私优先。** 在保留推理能力的同时支持 `store:false` 和零数据保留（ZDR）策略。
* **与助手消息分离。** 将推理与最终回复分开，避免干扰对话历史。

流式事件生命周期见[推理事件](https://docs.ag-ui.com/concepts/events.md#reasoning-events)。

## 厂商中立

AG-UI 的消息设计与厂商无关，便于与各家 AI 提供商的专有格式进行双向映射。

```typescript theme={null}
// Example: Converting AG-UI messages to OpenAI format
const openaiMessages = agUiMessages
  .filter((msg) => ["user", "system", "assistant"].includes(msg.role))
  .map((msg) => ({
    role: msg.role as "user" | "system" | "assistant",
    content: msg.content || "",
    // Map tool calls if present
    ...(msg.role === "assistant" && msg.toolCalls
      ? {
          tool_calls: msg.toolCalls.map((tc) => ({
            id: tc.id,
            type: tc.type,
            function: {
              name: tc.function.name,
              arguments: tc.function.arguments,
            },
          })),
        }
      : {}),
  }))
```

借助这一抽象，无论底层使用哪种 AI 服务，AG-UI 都能提供通用接口。

## 消息同步

客户端与服务器之间主要通过两种机制同步消息。

### 完整快照

`MESSAGES_SNAPSHOT` 事件提供对话中所有消息的完整视图。

```typescript theme={null}
interface MessagesSnapshotEvent {
  type: EventType.MESSAGES_SNAPSHOT
  messages: Message[] // Complete array of all messages
}
```

典型使用场景如下。

* 初始化对话
* 连接中断后
* 状态发生重大变化时
* 确保客户端与服务器同步

### 流式消息

实时交互时，可以在生成新消息的同时进行流式传输。

1. **开始消息**，表明正在创建新消息

   ```typescript theme={null}
   interface TextMessageStartEvent {
     type: EventType.TEXT_MESSAGE_START
     messageId: string
     role: string
   }
   ```

2. **流式传输内容**，逐段发送就绪的内容

   ```typescript theme={null}
   interface TextMessageContentEvent {
     type: EventType.TEXT_MESSAGE_CONTENT
     messageId: string
     delta: string // Text chunk to append
   }
   ```

3. **结束消息**，表明消息已完成
   ```typescript theme={null}
   interface TextMessageEndEvent {
     type: EventType.TEXT_MESSAGE_END
     messageId: string
   }
   ```

这种流式方式让用户能够立即获得反馈。

## 在消息中集成工具

AG-UI 将工具使用融入消息结构，让智能体能够执行操作并处理结果。

### 工具调用

工具调用嵌入助手消息中。

```typescript theme={null}
interface ToolCall {
  id: string // Unique ID for this tool call
  type: "function" // Type of tool call
  function: {
    name: string // Name of the function to call
    arguments: string // JSON-encoded string of arguments
  }
}
```

包含工具调用的助手消息示例

```typescript theme={null}
{
  id: "msg_123",
  role: "assistant",
  content: "I'll help you with that calculation.",
  toolCalls: [
    {
      id: "call_456",
      type: "function",
      function: {
        name: "calculate",
        arguments: '{"expression": "24 * 7"}'
      }
    }
  ]
}
```

### 工具结果

工具执行结果用工具消息表示。

```typescript theme={null}
{
  id: "result_789",
  role: "tool",
  content: "168",
  toolCallId: "call_456" // References the original tool call
}
```

由此形成清晰的工具使用流程。

1. 助手请求调用工具
2. 工具执行并返回结果
3. 助手可以引用结果并做出回应

## 流式工具调用

工具调用可像文本消息一样流式传输，让用户实时看到智能体的操作。

1. **开始工具调用**

   ```typescript theme={null}
   interface ToolCallStartEvent {
     type: EventType.TOOL_CALL_START
     toolCallId: string
     toolCallName: string
     parentMessageId?: string // Optional link to parent message
   }
   ```

2. **流式传输参数**

   ```typescript theme={null}
   interface ToolCallArgsEvent {
     type: EventType.TOOL_CALL_ARGS
     toolCallId: string
     delta: string // JSON fragment to append to arguments
   }
   ```

3. **结束工具调用**
   ```typescript theme={null}
   interface ToolCallEndEvent {
     type: EventType.TOOL_CALL_END
     toolCallId: string
   }
   ```

前端可随着智能体推理的推进逐步展示工具调用。

## 实际示例

下面是包含工具使用的完整对话示例。

```typescript theme={null}
// Conversation history
;[
  // User query
  {
    id: "msg_1",
    role: "user",
    content: "What's the weather in New York?",
  },

  // Assistant response with tool call
  {
    id: "msg_2",
    role: "assistant",
    content: "Let me check the weather for you.",
    toolCalls: [
      {
        id: "call_1",
        type: "function",
        function: {
          name: "get_weather",
          arguments: '{"location": "New York", "unit": "celsius"}',
        },
      },
    ],
  },

  // Tool result
  {
    id: "result_1",
    role: "tool",
    content:
      '{"temperature": 22, "condition": "Partly Cloudy", "humidity": 65}',
    toolCallId: "call_1",
  },

  // Assistant's final response using tool results
  {
    id: "msg_3",
    role: "assistant",
    content:
      "The weather in New York is partly cloudy with a temperature of 22°C and 65% humidity.",
  },
]
```

## 小结

AG-UI 消息结构在保持厂商中立的同时支持复杂的对话式 AI 体验。它统一消息的表示、同步和流式传输方式，让开发者可以采用一致的方式实现人与智能体的交互，无需考虑底层 AI 服务的差异。

这一系统既支持简单的文本交流，也支持复杂的工具工作流，同时兼顾实时响应与数据传输效率。


本文档使用开发者文档平台 [Mintlify](https://mintlify.com) 构建并托管。