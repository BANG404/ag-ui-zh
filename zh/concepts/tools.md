# 工具

> 了解工具及其如何支持人机协作的 AI 工作流

# 工具

工具是 AG-UI 协议的基本概念之一，让 AI 智能体能够与外部系统交互，并将人的判断融入工作流。

AG-UI 区分智能体后端定义的工具与客户端在运行时提供的工具。后端定义的工具保留在后端智能体或框架配置中。客户端定义的工具通过 `RunAgentInput.tools` 传递，让智能体能够回调应用特有的前端功能，例如界面操作、审批或由用户参与的工作流。

## 什么是工具？

在 AG-UI 中，工具是可供智能体调用的函数，用途包括以下几种。

1. 请求特定信息
2. 在外部系统中执行操作
3. 请求人工输入或确认
4. 使用专门能力

工具将 AI 推理与现实操作连接起来，让智能体能够完成仅靠对话无法完成的任务。

## 工具结构

工具采用统一结构，定义名称、用途和预期参数。

```typescript theme={null}
interface Tool {
  name: string // Unique identifier for the tool
  description: string // Human-readable explanation of what the tool does
  parameters: {
    // JSON Schema defining the tool's parameters
    type: "object"
    properties: {
      // Tool-specific parameters
    }
    required: string[] // Array of required parameter names
  }
}
```

`parameters` 字段使用 [JSON Schema](https://json-schema.org/) 定义工具接受的参数结构。智能体据此生成有效的工具调用，前端据此校验和解析工具参数。

## 前端定义的工具

AG-UI 工具系统的一个关键特性是前端可以定义工具，并在执行期间将其传给智能体。

```typescript theme={null}
// Define tools in the frontend
const userConfirmationTool = {
  name: "confirmAction",
  description: "Ask the user to confirm a specific action before proceeding",
  parameters: {
    type: "object",
    properties: {
      action: {
        type: "string",
        description: "The action that needs user confirmation",
      },
      importance: {
        type: "string",
        enum: ["low", "medium", "high", "critical"],
        description: "The importance level of the action",
      },
    },
    required: ["action"],
  },
}

// Pass tools to the agent during execution
agent.runAgent({
  tools: [userConfirmationTool],
  // Other parameters...
})
```

这种方式有以下优点。

1. **前端控制**。前端决定向智能体开放哪些能力
2. **动态能力**。可根据用户权限、上下文或应用状态添加和移除工具
3. **职责分离**。智能体专注于推理，前端负责实现工具
4. **安全性**。敏感操作由应用掌控，智能体无权自行决定

`RunAgentInput.tools` 只用于客户端提供的工具，无需囊括后端智能体可用的全部工具。如果集成含有后端工具，请在后端框架中定义，或通过智能体能力声明，避免从客户端发送这些工具的模式。

## 工具调用生命周期

智能体需要使用工具时，会遵循标准化的事件序列。

1. **ToolCallStart** 通过唯一 ID 和工具名称标记一次工具调用开始

   ```typescript theme={null}
   {
     type: EventType.TOOL_CALL_START,
     toolCallId: "tool-123",
     toolCallName: "confirmAction",
     parentMessageId: "msg-456" // Optional reference to a message
   }
   ```

2. **ToolCallArgs** 在生成参数的同时流式传输

   ```typescript theme={null}
   {
     type: EventType.TOOL_CALL_ARGS,
     toolCallId: "tool-123",
     delta: '{"act' // Partial JSON being streamed
   }
   ```

   ```typescript theme={null}
   {
     type: EventType.TOOL_CALL_ARGS,
     toolCallId: "tool-123",
     delta: 'ion":"Depl' // More JSON being streamed
   }
   ```

   ```typescript theme={null}
   {
     type: EventType.TOOL_CALL_ARGS,
     toolCallId: "tool-123",
     delta: 'oy the application to production"}' // Final JSON fragment
   }
   ```

3. **ToolCallEnd** 标记工具调用结束
   ```typescript theme={null}
   {
     type: EventType.TOOL_CALL_END,
     toolCallId: "tool-123"
   }
   ```

前端累积增量以构建完整的工具调用参数。调用描述完成后，前端即可执行工具，并将结果返回给智能体。

### 工具调用元数据

以上三种事件均可携带 `metadata` 对象。它们的元数据累积到**工具调用本身**，不会累积到所属助手消息。

```typescript theme={null}
assistantMessage.toolCalls[0].metadata
// { provider: "anthropic", latencyMs: 84 }
```

这是有意的设计。一条助手消息可能拥有多个工具调用，若将元数据合并到父消息，结果就会取决于工具调用交错的次序。每个调用单独保留元数据可以避免歧义。

`ToolCallResult` 会创建一条工具消息，因此与其他构建消息的事件一样，其元数据合并到这条消息中。见[元数据](https://docs.ag-ui.com/concepts/metadata.md)。

## 工具结果

工具执行后，结果会以“工具消息”的形式回传给智能体。

```typescript theme={null}
{
  id: "result-789",
  role: "tool",
  content: "true", // Tool result as a string
  toolCallId: "tool-123" // References the original tool call
}
```

这条消息会加入对话历史，智能体可在后续响应中引用和利用工具结果。

若工具未能成功执行，将 `error` 设为失败消息。

```typescript theme={null}
{
  id: "result-789",
  role: "tool",
  content: "Deployment blocked: the production environment is locked",
  toolCallId: "tool-123",
  error: "the production environment is locked" // Marks this result as a failure
}
```

协议通过 `error` 表达客户端工具执行失败。若缺少该字段，智能体就只能根据前端写入 `content` 的内容判断，无法明确区分成功与失败。完整的 `ToolMessage` 结构见[消息](https://docs.ag-ui.com/concepts/messages.md)。

## 人机协作工作流

AG-UI 工具系统特别适合实现人机协作工作流。开发者可以定义请求人工输入或确认的工具，让 AI 的自主操作与人的判断自然结合。

例如，流程可以如下。

1. 智能体需要做出重要决策
2. 智能体调用 `confirmAction` 工具并传入决策详情
3. 前端向用户展示确认对话框
4. 用户输入意见
5. 前端将用户的决定回传给智能体
6. 智能体在了解用户选择后继续处理

这种模式适用于以下场景。

* **审批工作流**。AI 提议需要人工批准的操作
* **数据核验**。由人检查或修正 AI 生成的数据
* **协同决策**。AI 与人共同解决复杂问题
* **监督学习**。利用人工反馈改善 AI 后续决策

## CopilotKit 集成

[CopilotKit](https://docs.copilotkit.ai/) 提供 [`useCopilotAction`](https://docs.copilotkit.ai/guides/frontend-actions) 钩子，简化了在 React 应用中使用 AG-UI 工具的过程。

```tsx theme={null}
import { useCopilotAction } from "@copilotkit/react-core"

// Define a tool for user confirmation
useCopilotAction({
  name: "confirmAction",
  description: "Ask the user to confirm an action",
  parameters: {
    type: "object",
    properties: {
      action: {
        type: "string",
        description: "The action to confirm",
      },
    },
    required: ["action"],
  },
  handler: async ({ action }) => {
    // Show a confirmation dialog
    const confirmed = await showConfirmDialog(action)
    return confirmed ? "approved" : "rejected"
  },
})
```

采用这种方式，可以轻松定义与 React 组件集成的工具，并以简洁的声明式写法处理工具执行逻辑。

## 工具示例

以下是 AG-UI 应用中一些常见的工具类型。

### 用户确认

```typescript theme={null}
{
  name: "confirmAction",
  description: "Ask the user to confirm an action",
  parameters: {
    type: "object",
    properties: {
      action: {
        type: "string",
        description: "The action to confirm"
      },
      importance: {
        type: "string",
        enum: ["low", "medium", "high", "critical"],
        description: "The importance level"
      }
    },
    required: ["action"]
  }
}
```

### 数据检索

```typescript theme={null}
{
  name: "fetchUserData",
  description: "Retrieve data about a specific user",
  parameters: {
    type: "object",
    properties: {
      userId: {
        type: "string",
        description: "ID of the user"
      },
      fields: {
        type: "array",
        items: {
          type: "string"
        },
        description: "Fields to retrieve"
      }
    },
    required: ["userId"]
  }
}
```

### 用户界面控制

```typescript theme={null}
{
  name: "navigateTo",
  description: "Navigate to a different page or view",
  parameters: {
    type: "object",
    properties: {
      destination: {
        type: "string",
        description: "Destination page or view"
      },
      params: {
        type: "object",
        description: "Optional parameters for the navigation"
      }
    },
    required: ["destination"]
  }
}
```

### 内容生成

```typescript theme={null}
{
  name: "generateImage",
  description: "Generate an image based on a description",
  parameters: {
    type: "object",
    properties: {
      prompt: {
        type: "string",
        description: "Description of the image to generate"
      },
      style: {
        type: "string",
        description: "Visual style for the image"
      },
      dimensions: {
        type: "object",
        properties: {
          width: { type: "number" },
          height: { type: "number" }
        },
        description: "Dimensions of the image"
      }
    },
    required: ["prompt"]
  }
}
```

## 最佳实践

为 AG-UI 设计工具时，请注意以下几点。

1. **清晰命名**。用描述性强、体现动作的名称
2. **详细说明**。充分描述工具，帮助智能体理解何时及如何使用
3. **结构化参数**。使用含义清晰的字段名和约束，精确定义参数模式
4. **必填字段**。仅将确实必要的参数标为必填
5. **错误处理**。在工具执行代码中实现可靠的错误处理
6. **用户体验**。为工具设计能给人工决策提供适当上下文的界面

## 小结

AG-UI 工具将 AI 推理连接到现实操作，支持汇集 AI 与人类智慧的复杂工作流。开发者可以在前端定义工具并传给智能体，构建高效的人机协作体验。

工具系统特别适合由人参与的工作流。AI 提出操作建议，关键决策交由人做出。这在自动化与人的判断之间取得平衡，让 AI 既有实用能力又值得信赖。


本文档使用开发者文档平台 [Mintlify](https://mintlify.com) 构建并托管。