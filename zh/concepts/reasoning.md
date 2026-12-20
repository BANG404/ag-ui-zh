# 推理

> AG-UI 如何支持大语言模型推理的可见性与连续性

# 推理

AG-UI 原生支持大语言模型推理，让思维链可见，同时保护隐私并在不同对话轮次之间维持状态连续性。

## 概览

现代大语言模型越来越多地借助思维链推理提升回复质量。AG-UI 的推理支持解决三个关键问题。

* **推理可见性**。向用户展示摘要等推理信号，无需暴露原始思维链
* **状态连续性**。即使采用 `store:false` 或零数据保留（ZDR）策略，也可以借助加密推理项跨轮次维持推理上下文
* **隐私合规**。在保留推理能力的同时满足企业隐私要求

> [!TIP]
>
> 推理消息与活动消息用途不同，用来表示智能体
> 内部的思考过程，可以加密以保护隐私，
> 并应在后续轮次回传给智能体进一步处理。

## ReasoningMessage

`ReasoningMessage` 类型表示消息历史中的推理内容。

```typescript theme={null}
interface ReasoningMessage {
  id: string
  role: "reasoning"
  content: string // Reasoning content (visible to client)
  encryptedValue?: string // Optional encrypted reasoning for state continuity
}
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `id` | `string` | 推理消息的唯一标识符 |
| `role` | `"reasoning"` | 消息角色判别字段 |
| `content` | `string` | 客户端可见的推理内容 |
| `encryptedValue` | `string?` | 用于维持状态连续性的加密思维链数据块 |

主要特点

* **与助手消息分离**。推理与最终回复分开，避免干扰对话历史
* **支持流式传输**。内容通过流式事件到达
* **可选加密**。若存在 `encryptedValue`，则表示加密的思维链，客户端仅按原样存储和转发

## 推理事件

推理事件管理推理消息的生命周期。完整的事件参考见[事件](https://docs.ag-ui.com/concepts/events.md#reasoning-events)。

### 事件流程

典型的推理流程如下。

```mermaid theme={null}
sequenceDiagram
    participant Agent
    participant Client

    Note over Agent,Client: Reasoning begins
    Agent->>Client: ReasoningStart

    Note over Agent,Client: Stream visible reasoning
    Agent->>Client: ReasoningMessageStart
    Agent->>Client: ReasoningMessageContent (delta)
    Agent->>Client: ReasoningMessageContent (delta)
    Agent->>Client: ReasoningMessageEnd

    Note over Agent,Client: Attach encrypted chain-of-thought
    Agent->>Client: ReasoningEncryptedValue

    Note over Agent,Client: Reasoning completes
    Agent->>Client: ReasoningEnd
```

### 事件类型

| 事件 | 用途 |
| - | - |
| `ReasoningStart` | 标记推理阶段开始 |
| `ReasoningMessageStart` | 开启一条流式推理消息 |
| `ReasoningMessageContent` | 传送推理内容片段 |
| `ReasoningMessageEnd` | 结束一条推理消息 |
| `ReasoningMessageChunk` | 自动管理消息生命周期的便捷事件 |
| `ReasoningEnd` | 标记推理完成 |
| `ReasoningEncryptedValue` | 将加密思维链附加到消息或工具调用上 |

## 隐私与合规

AG-UI 的推理机制遵循隐私优先原则。

### 零数据保留（ZDR）

对要求零数据保留的部署环境，请注意以下几点。

1. **加密推理值**可跨轮次携带状态，客户端无需存储自身能够解密的内容
2. 客户端通过 `ReasoningEncryptedValue` 事件原样接收和转发 `encryptedValue` 数据块
3. 只有智能体或获授权的后端才能解密推理内容

### 可见性控制

智能体可以控制向用户展示哪些推理内容。

* **完全可见**。通过 `ReasoningMessageContent` 事件流式传输完整思维链
* **仅显示摘要**。发送简明摘要，并将详细推理作为加密值附加
* **隐藏**。仅使用 `ReasoningEncryptedValue` 事件，不展示流式内容

### 合规注意事项

| 要求 | 解决方案 |
| - | - |
| GDPR 删除权 | 可以丢弃加密内容并保留推理能力 |
| SOC 2 数据处理 | 客户端始终不以明文存储推理内容 |
| HIPAA 最低必要原则 | 仅展示摘要，详细推理保持加密 |
| 审计日志 | `ReasoningStart` 和 `ReasoningEnd` 事件提供审计记录，无需暴露内容 |

## 实现示例

### 基本推理流程

以下简单示例展示可见推理。

```typescript theme={null}
// Agent emits reasoning start
yield {
  type: "REASONING_START",
  messageId: "reasoning-001",
}

// Stream visible reasoning content
yield {
  type: "REASONING_MESSAGE_START",
  messageId: "msg-123",
  role: "reasoning",
}

yield {
  type: "REASONING_MESSAGE_CONTENT",
  messageId: "msg-123",
  delta: "Let me ",
}

yield {
  type: "REASONING_MESSAGE_CONTENT",
  messageId: "msg-123",
  delta: "think through ",
}

yield {
  type: "REASONING_MESSAGE_CONTENT",
  messageId: "msg-123",
  delta: "this step ",
}

yield {
  type: "REASONING_MESSAGE_CONTENT",
  messageId: "msg-123",
  delta: "by step...",
}

yield {
  type: "REASONING_MESSAGE_END",
  messageId: "msg-123",
}

// End reasoning
yield {
  type: "REASONING_END",
  messageId: "reasoning-001",
}
```

### 借助加密内容维持状态连续性

若要在不暴露内容的情况下跨轮次保留推理状态，可使用 `ReasoningEncryptedValue` 事件将加密思维链附加到消息或工具调用上。

```typescript theme={null}
// Agent emits reasoning start
yield {
  type: "REASONING_START",
  messageId: "reasoning-002",
}

// Stream a visible summary for the user
yield {
  type: "REASONING_MESSAGE_START",
  messageId: "msg-456",
  role: "reasoning",
}

yield {
  type: "REASONING_MESSAGE_CONTENT",
  messageId: "msg-456",
  delta: "Analyzing your request...",
}

yield {
  type: "REASONING_MESSAGE_END",
  messageId: "msg-456",
}

// Attach encrypted chain-of-thought to the reasoning message
yield {
  type: "REASONING_ENCRYPTED_VALUE",
  subtype: "message",
  entityId: "msg-456",
  encryptedValue: "eyJhbGciOiJBMjU2R0NNIiwiZW5jIjoiQTI1NkdDTSJ9...",
}

yield {
  type: "REASONING_END",
  messageId: "reasoning-002",
}

// On subsequent turns, client sends back the message with encryptedValue
// which the agent can decrypt to restore reasoning context
```

### 将加密推理附加到工具调用

也可将加密推理附加到工具调用上，记录智能体选择特定参数的原因或对结果的解读。

```typescript theme={null}
// Tool call with encrypted reasoning
yield {
  type: "TOOL_CALL_START",
  toolCallId: "tool-123",
  toolCallName: "search_database",
  parentMessageId: "msg-789",
}

yield {
  type: "TOOL_CALL_ARGS",
  toolCallId: "tool-123",
  delta: '{"query": "user preferences"}',
}

yield {
  type: "TOOL_CALL_END",
  toolCallId: "tool-123",
}

// Attach encrypted reasoning explaining why this tool was called
yield {
  type: "REASONING_ENCRYPTED_VALUE",
  subtype: "tool-call",
  entityId: "tool-123",
  encryptedValue: "encrypted-reasoning-about-tool-selection...",
}
```

### 符合 ZDR 要求的实现

适用于零数据保留场景。

```typescript theme={null}
// Server-side: encrypt reasoning before sending
const encryptedReasoning = await encrypt(detailedChainOfThought, secretKey)

yield {
  type: "REASONING_START",
  messageId: "reasoning-003",
}

// Only emit a high-level summary to the client
yield {
  type: "REASONING_MESSAGE_CHUNK",
  messageId: "summary-001",
  delta: "Processing your request securely...",
}

yield {
  type: "REASONING_MESSAGE_CHUNK",
  messageId: "summary-001",
  delta: "", // Empty delta closes the message
}

// Attach the encrypted chain-of-thought
yield {
  type: "REASONING_ENCRYPTED_VALUE",
  subtype: "message",
  entityId: "summary-001",
  encryptedValue: encryptedReasoning,
}

yield {
  type: "REASONING_END",
  messageId: "reasoning-003",
}

// Client stores only:
// - The encrypted blob (cannot decrypt)
// - The summary text (no sensitive details)
// Full reasoning is never persisted in plaintext
```

### 使用便捷的片段事件

`ReasoningMessageChunk` 事件自动管理消息生命周期，简化实现。

```typescript theme={null}
// First chunk with messageId starts the message automatically
yield {
  type: "REASONING_MESSAGE_CHUNK",
  messageId: "msg-789",
  delta: "Analyzing the problem space...",
}

// Subsequent chunks continue the stream
yield {
  type: "REASONING_MESSAGE_CHUNK",
  messageId: "msg-789",
  delta: " Considering multiple approaches...",
}

// Empty delta (or next non-reasoning event) closes automatically
yield {
  type: "REASONING_MESSAGE_CHUNK",
  messageId: "msg-789",
  delta: "",
}
```

## 客户端集成

### 处理推理事件

```typescript theme={null}
import { EventType, type BaseEvent } from "@ag-ui/core"

function handleEvent(event: BaseEvent) {
  switch (event.type) {
    case EventType.REASONING_START:
      // Initialize reasoning UI (e.g., "thinking" indicator)
      console.log("Agent is reasoning...")
      break

    case EventType.REASONING_MESSAGE_CONTENT:
      // Append visible reasoning to UI
      appendReasoningText(event.messageId, event.delta)
      break

    case EventType.REASONING_ENCRYPTED_VALUE:
      // Store encrypted value for the referenced entity
      if (event.subtype === "message") {
        storeMessageEncryptedValue(event.entityId, event.encryptedValue)
      } else if (event.subtype === "tool-call") {
        storeToolCallEncryptedValue(event.entityId, event.encryptedValue)
      }
      break

    case EventType.REASONING_END:
      // Finalize reasoning UI
      console.log("Reasoning complete")
      break
  }
}
```

### 回传加密推理

发起后续请求时，请包含已存储的加密值。

```typescript theme={null}
const response = await agent.run({
  threadId: "thread-123",
  messages: [
    ...previousMessages,
    {
      id: "reasoning-002",
      role: "reasoning",
      content: "Analyzing your request...", // Visible summary
      encryptedValue: storedEncryptedBlob, // Opaque to client
    },
    {
      id: "user-msg-001",
      role: "user",
      content: "Follow up question...",
    },
  ],
})
```

## 从 Thinking 事件迁移

> [!WARNING]
>
> `THINKING_*` 事件已弃用，将在 1.0.0 版中移除。
> 新实现应使用 `REASONING_*` 事件。

### 已弃用事件

下列事件已弃用。

| 已弃用事件 | 替代事件 |
| - | - |
| `THINKING_START` | `REASONING_START` |
| `THINKING_END` | `REASONING_END` |
| `THINKING_TEXT_MESSAGE_START` | `REASONING_MESSAGE_START` |
| `THINKING_TEXT_MESSAGE_CONTENT` | `REASONING_MESSAGE_CONTENT` |
| `THINKING_TEXT_MESSAGE_END` | `REASONING_MESSAGE_END` |

### 迁移步骤

1. **更新事件类型**。将所有 `THINKING_*` 事件类型替换为对应的 `REASONING_*` 类型
2. **更新消息类型**。使用带有 `role: "reasoning"` 的 `ReasoningMessage`，取代所有思考专用消息类型
3. **支持加密值**。考虑使用 `ReasoningEncryptedValue` 事件以更好地满足隐私合规要求
4. **充分测试**。确保现有功能在新事件类型下正常工作

### 迁移示例

迁移前（已弃用）

```typescript theme={null}
// ❌ Deprecated - do not use
yield { type: "THINKING_START", messageId: "think-001" }
yield { type: "THINKING_TEXT_MESSAGE_START", messageId: "msg-001" }
yield { type: "THINKING_TEXT_MESSAGE_CONTENT", messageId: "msg-001", delta: "..." }
yield { type: "THINKING_TEXT_MESSAGE_END", messageId: "msg-001" }
yield { type: "THINKING_END", messageId: "think-001" }
```

迁移后（当前用法）

```typescript theme={null}
// ✅ Current implementation
yield { type: "REASONING_START", messageId: "reasoning-001" }
yield { type: "REASONING_MESSAGE_START", messageId: "msg-001", role: "assistant" }
yield { type: "REASONING_MESSAGE_CONTENT", messageId: "msg-001", delta: "..." }
yield { type: "REASONING_MESSAGE_END", messageId: "msg-001" }
yield { type: "REASONING_END", messageId: "reasoning-001" }
```

## 最佳实践

1. **开始和结束事件始终成对**。每个 `ReasoningStart` 都应有对应的 `ReasoningEnd`
2. **对敏感推理使用加密值**。思维链包含敏感信息时，使用 `ReasoningEncryptedValue` 将加密内容附加到消息或工具调用上
3. **提供用户反馈**。即使推理已加密，也应发送可见的摘要，让用户知道智能体正在工作
4. **妥善处理事件缺失**。客户端应能应对不完整的事件流
5. **考虑带宽**。对于特别长的推理链，可仅发送摘要以减少数据传输

## 相关文档

* [事件](https://docs.ag-ui.com/concepts/events.md#reasoning-events) 提供完整的事件类型参考
* [消息](https://docs.ag-ui.com/concepts/messages.md#reasoning-messages) 介绍消息类型
* [序列化](https://docs.ag-ui.com/concepts/serialization.md) 介绍状态连续性与谱系


本文档使用开发者文档平台 [Mintlify](https://mintlify.com) 构建并托管。