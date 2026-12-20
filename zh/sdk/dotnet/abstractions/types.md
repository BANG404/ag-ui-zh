# 类型

> AGUI.Abstractions 协议类型参考

# AGUI.Abstractions 类型

`AGUI.Abstractions` 包含 AG-UI .NET 客户端与服务器共用的协议模型。JSON 传输字段名使用小驼峰式，与 AG-UI 协议一致。

## RunAgentInput

`RunAgentInput` 是运行智能体的请求数据。在 HTTP API 中，它是 `POST` 请求的正文。

```csharp theme={null}
using System.Text.Json;
using AGUI.Abstractions;

var input = new RunAgentInput
{
    ThreadId = "thread-1",
    RunId = "run-1",
    Messages =
    [
        new AGUIUserMessage
        {
            Id = "msg-1",
            Content = "Hello!"
        }
    ],
    Tools =
    [
        new AGUITool
        {
            Name = "get_weather",
            Description = "Get the weather for a city",
            Parameters = JsonDocument.Parse("""
                {
                  "type": "object",
                  "properties": {
                    "city": { "type": "string" }
                  },
                  "required": ["city"]
                }
                """).RootElement.Clone()
        }
    ]
};
```

| C# 属性 | JSON 字段 | 类型 | 说明 |
| - | - | - | - |
| `ThreadId` | `threadId` | `string` | 会话线程 ID |
| `RunId` | `runId` | `string` | 当前运行 ID |
| `ParentRunId` | `parentRunId` | `string?` | 可选的谱系指针，用于分支或回溯 |
| `Messages` | `messages` | `IList<AGUIMessage>` | 会话消息 |
| `Tools` | `tools` | `IList<AGUITool>?` | 智能体可用的工具 |
| `State` | `state` | `JsonElement?` | 当前前端或智能体状态 |
| `Resume` | `resume` | `IList<AGUIResume>?` | 用于恢复中断运行的数据 |
| `Context` | `context` | `IList<AGUIContext>?` | 提供给智能体的上下文对象 |
| `ForwardedProperties` | `forwardedProps` | `JsonElement` | 客户端转发的附加属性 |

## AGUIResume

`RunAgentInput.Resume` 中对上次运行某个中断的单条响应。完整的恢复契约见[中断](https://docs.ag-ui.com/concepts/interrupts.md#resuming-a-run)。

| C# 属性 | JSON 字段 | 类型 | 说明 |
| - | - | - | - |
| `InterruptId` | `interruptId` | `string` | 此条目响应的中断 ID |
| `Status` | `status` | `string` | 用户已回复时为 `ResumeStatus.Resolved`，放弃时为 `ResumeStatus.Cancelled` |
| `Payload` | `payload` | `JsonElement?` | 响应本身，按中断的 `responseSchema` 验证 |
| `Metadata` | `metadata` | `JsonElement?` | 响应的封装数据，如签名和路由键，不包含答案本身 |

`Metadata` 遵循协议其他元数据的约定。键名不限，值可以是任意 JSON 值，包括 `null`。传输时，整体可以缺省或为对象，不能为 `null`。`ag-ui` 键（`AGUIMetadata.ReservedKey`）为保留键。恢复条目是请求字段，不接收合并内容，详见[元数据](https://docs.ag-ui.com/concepts/metadata.md#resume-entries)。对于非工具中断，托管层将其传递到 `InterruptResponseContent.Metadata`，`AGUIChatClient` 从 `InterruptResponseContent` 复制到待发送条目中。工具审批条目经过 MEAI 自有的审批内容类型转换，该类型没有元数据接口。如有需要，可通过 `RunAgentInput.Resume` 从原始条目读取。

## 消息类型

消息由以 `AGUIMessage` 为根的封闭类型层次结构表示。基类型仅包含所有角色共有的 `Id`、`Role` 和 `Metadata` 字段。`content`、`name`、`encryptedValue`、`toolCalls` 和 `toolCallId` 等角色专属属性在对应的密封角色类中声明。

> [!NOTE]
>
> `Metadata`（`JsonElement?`，JSON 字段 `metadata`）由各消息
> 角色及 `AGUIToolCall` 携带，为简洁起见，下表省略该字段。
> 它的键名不限，值可为任意 JSON 值，包括 `null`。
> 对象本身可以缺省，但不能为 `null`。
> `AGUIMetadata.ReservedKey`（`"ag-ui"`）保留给 AG-UI 自用。
> 系统根据事件构建消息时，会逐步累积元数据，而工具调用
> 事件的元数据则累积到工具调用本身。合并规则参见
> [元数据](https://docs.ag-ui.com/concepts/metadata.md)。

```csharp theme={null}
public abstract class AGUIMessage
{
    public string? Id { get; set; } // "id"
    public abstract string Role { get; } // "role"
    public JsonElement? Metadata { get; set; } // "metadata"
}
```

### 角色

`Role` 属性返回 `AGUIRoles` 中的以下小写常量之一。

| 常量 | JSON 值 |
| - | - |
| `AGUIRoles.Developer` | `developer` |
| `AGUIRoles.System` | `system` |
| `AGUIRoles.Assistant` | `assistant` |
| `AGUIRoles.User` | `user` |
| `AGUIRoles.Tool` | `tool` |
| `AGUIRoles.Activity` | `activity` |
| `AGUIRoles.Reasoning` | `reasoning` |

### AGUIDeveloperMessage

```csharp theme={null}
var message = new AGUIDeveloperMessage
{
    Id = "dev-1",
    Content = "Prefer concise answers.",
    Name = "policy"
};
```

| C# 属性 | JSON 字段 | 类型 | 说明 |
| - | - | - | - |
| `Id` | `id` | `string?` | 消息 ID |
| `Role` | `role` | `"developer"` | 固定的角色判别值 |
| `Content` | `content` | `string` | 开发者指令内容 |
| `Name` | `name` | `string?` | 可选的发送者名称 |
| `EncryptedValue` | `encryptedValue` | `string?` | 可选的不透明加密值 |

### AGUISystemMessage

```csharp theme={null}
var message = new AGUISystemMessage
{
    Id = "sys-1",
    Content = "You are a helpful assistant.",
    Name = "system"
};
```

| C# 属性 | JSON 字段 | 类型 | 说明 |
| - | - | - | - |
| `Id` | `id` | `string?` | 消息 ID |
| `Role` | `role` | `"system"` | 固定的角色判别值 |
| `Content` | `content` | `string` | 系统指令内容 |
| `Name` | `name` | `string?` | 可选的发送者名称 |
| `EncryptedValue` | `encryptedValue` | `string?` | 可选的不透明加密值 |

### AGUIAssistantMessage

```csharp theme={null}
var message = new AGUIAssistantMessage
{
    Id = "asst-1",
    Content = "I can help with that.",
    ToolCalls =
    [
        new AGUIToolCall
        {
            Id = "call-1",
            Function = new AGUIToolCallFunction
            {
                Name = "get_weather",
                Arguments = """{"city":"Seattle"}"""
            }
        }
    ]
};
```

| C# 属性 | JSON 字段 | 类型 | 说明 |
| - | - | - | - |
| `Id` | `id` | `string?` | 消息 ID |
| `Role` | `role` | `"assistant"` | 固定的角色判别值 |
| `Content` | `content` | `string?` | 可选的助手文本 |
| `Name` | `name` | `string?` | 可选的助手名称 |
| `EncryptedValue` | `encryptedValue` | `string?` | 可选的不透明加密值 |
| `ToolCalls` | `toolCalls` | `IList<AGUIToolCall>?` | 消息发起的工具调用 |

### AGUIUserMessage

`AGUIUserMessage.Content` 的值类型为 `AGUIContent`，对应 AG-UI 传输联合类型 `string | InputContent[]`。

```csharp theme={null}
var textOnly = new AGUIUserMessage
{
    Id = "user-1",
    Content = "Summarize this image."
};

AGUIInputContent textPart = new AGUITextInputContent
{
    Text = "What is shown here?"
};

AGUIInputContent imagePart = new AGUIImageInputContent
{
    Source = new AGUIInputContentUrlSource
    {
        Value = "https://example.com/screen.png",
        MimeType = "image/png"
    }
};

var multimodal = new AGUIUserMessage
{
    Id = "user-2",
    Content = [textPart, imagePart]
};
```

`AGUIContent` 支持从 `string`、`List<AGUIInputContent>`、`AGUIInputContent[]` 隐式转换，并提供集合构建器，因而支持 C# 集合表达式。读取时，它通过 `IReadOnlyList<AGUIInputContent>` 将纯字符串呈现为一个 `AGUITextInputContent` 片段。

| C# 属性 | JSON 字段 | 类型 | 说明 |
| - | - | - | - |
| `Id` | `id` | `string?` | 消息 ID |
| `Role` | `role` | `"user"` | 固定的角色判别值 |
| `Content` | `content` | `AGUIContent` | 纯文本或有序的多模态片段 |
| `Name` | `name` | `string?` | 可选的用户名 |
| `EncryptedValue` | `encryptedValue` | `string?` | 可选的不透明加密值 |

`AGUIInputContent` 类型层次结构见[多模态输入](https://docs.ag-ui.com/sdk/dotnet/abstractions/multimodal-inputs.md)。

### AGUIToolMessage

```csharp theme={null}
var message = new AGUIToolMessage
{
    Id = "tool-msg-1",
    ToolCallId = "call-1",
    Content = """{"temperature":72}"""
};

// A result may also carry content parts — a document the tool returned, say.
var attachment = new AGUIToolMessage
{
    Id = "tool-msg-2",
    ToolCallId = "call-2",
    Content =
    [
        new AGUITextInputContent { Text = "Invoice attached." },
        new AGUIDocumentInputContent
        {
            Source = new AGUIInputContentUrlSource { Value = "https://example.com/INV-2291.pdf", MimeType = "application/pdf" },
        },
    ],
};
```

| C# 属性 | JSON 字段 | 类型 | 说明 |
| - | - | - | - |
| `Id` | `id` | `string?` | 消息 ID |
| `Role` | `role` | `"tool"` | 固定的角色判别值 |
| `Content` | `content` | `AGUIContent` | 工具结果，与用户消息一样，可以是纯文本或有序内容片段 |
| `ToolCallId` | `toolCallId` | `string` | 此消息响应的工具调用 ID |
| `Error` | `error` | `string?` | 可选的错误消息 |
| `EncryptedValue` | `encryptedValue` | `string?` | 可选的不透明加密值 |

### AGUIActivityMessage

```csharp theme={null}
var message = new AGUIActivityMessage
{
    Id = "activity-1",
    ActivityType = "PLAN",
    Content = JsonDocument.Parse("""{"status":"running"}""").RootElement.Clone()
};
```

| C# 属性 | JSON 字段 | 类型 | 说明 |
| - | - | - | - |
| `Id` | `id` | `string?` | 消息 ID |
| `Role` | `role` | `"activity"` | 固定的角色判别值 |
| `ActivityType` | `activityType` | `string` | 用于选择渲染器的活动判别值 |
| `Content` | `content` | `JsonElement` | 结构化活动数据 |

### AGUIReasoningMessage

```csharp theme={null}
var message = new AGUIReasoningMessage
{
    Id = "reasoning-1",
    Content = "Thinking through the problem..."
};
```

| C# 属性 | JSON 字段 | 类型 | 说明 |
| - | - | - | - |
| `Id` | `id` | `string?` | 消息 ID |
| `Role` | `role` | `"reasoning"` | 固定的角色判别值 |
| `Content` | `content` | `string` | 推理文本 |
| `EncryptedValue` | `encryptedValue` | `string?` | 可选的不透明加密值 |

### AGUIToolCall

```csharp theme={null}
var call = new AGUIToolCall
{
    Id = "call-1",
    Type = "function",
    Function = new AGUIToolCallFunction
    {
        Name = "get_weather",
        Arguments = """{"city":"Seattle"}"""
    }
};
```

| C# 属性 | JSON 字段 | 类型 | 说明 |
| - | - | - | - |
| `Id` | `id` | `string` | 工具调用 ID |
| `Type` | `type` | `string` | 工具调用类型，默认为 `"function"` |
| `Function` | `function` | `AGUIToolCallFunction` | 函数名和 JSON 编码的参数 |
| `EncryptedValue` | `encryptedValue` | `string?` | 可选的不透明加密值 |

`AGUIToolCallFunction` 包含 `Name`（`name`）和 `Arguments`（`arguments`）。

## 上下文

`AGUIContext` 表示提供给智能体的一条上下文信息。

```csharp theme={null}
var context = new AGUIContext
{
    Description = "Current customer tier",
    Value = "enterprise"
};
```

| C# 属性 | JSON 字段 | 类型 | 说明 |
| - | - | - | - |
| `Description` | `description` | `string` | 上下文含义的说明 |
| `Value` | `value` | `string` | 上下文值 |

## 工具

`AGUITool` 定义智能体可以调用的工具。

```csharp theme={null}
var tool = new AGUITool
{
    Name = "get_weather",
    Description = "Get the weather for a city",
    Parameters = JsonDocument.Parse("""
        {
          "type": "object",
          "properties": {
            "city": { "type": "string" }
          },
          "required": ["city"]
        }
        """).RootElement.Clone(),
    Metadata = JsonDocument.Parse("""{"ui":"compact"}""").RootElement.Clone()
};
```

| C# 属性 | JSON 字段 | 类型 | 说明 |
| - | - | - | - |
| `Name` | `name` | `string` | 工具名称 |
| `Description` | `description` | `string?` | 可选的工具描述 |
| `Parameters` | `parameters` | `JsonElement` | 工具参数的 JSON Schema |
| `Metadata` | `metadata` | `JsonElement?` | 可选的任意工具元数据 |

## 状态

在 `RunAgentInput.State` 中，状态表示为 `JsonElement?`。在 `StateSnapshotEvent` 和 `StateDeltaEvent` 中，状态以 `JsonElement` 数据承载。

```csharp theme={null}
input.State = JsonDocument.Parse("""{"draft":"hello"}""").RootElement.Clone();
```

状态结构由智能体定义，协议仅负责传输。

## AgentCapabilities

`AgentCapabilities` 是智能体可对外提供的结构化声明，客户端可据此发现它支持的能力。所有字段均可选。

```csharp theme={null}
var capabilities = new AgentCapabilities
{
    Identity = new IdentityCapabilities
    {
        Name = "Support Agent",
        Version = "1.0.0"
    },
    Transport = new TransportCapabilities
    {
        Streaming = true,
        Resumable = true
    },
    Tools = new ToolsCapabilities
    {
        Supported = true,
        ClientProvided = true
    },
    Multimodal = new MultimodalCapabilities
    {
        Input = new MultimodalInputCapabilities
        {
            Image = true,
            Audio = true,
            Pdf = true
        }
    }
};
```

| C# 属性 | JSON 字段 | 类型 | 说明 |
| - | - | - | - |
| `Identity` | `identity` | `IdentityCapabilities?` | 智能体标识和元数据 |
| `Transport` | `transport` | `TransportCapabilities?` | 流式传输、WebSocket、二进制、推送和恢复支持 |
| `Tools` | `tools` | `ToolsCapabilities?` | 工具支持及工具调用配置 |
| `Output` | `output` | `OutputCapabilities?` | 结构化输出和支持的 MIME 类型 |
| `State` | `state` | `StateCapabilities?` | 快照、增量、记忆和持久化支持 |
| `MultiAgent` | `multiAgent` | `MultiAgentCapabilities?` | 委派、移交和子智能体信息 |
| `Reasoning` | `reasoning` | `ReasoningCapabilities?` | 推理、流式传输和加密推理支持 |
| `Multimodal` | `multimodal` | `MultimodalCapabilities?` | 多模态输入和输出支持 |
| `Execution` | `execution` | `ExecutionCapabilities?` | 代码执行以及迭代次数和时间限制 |
| `HumanInTheLoop` | `humanInTheLoop` | `HumanInTheLoopCapabilities?` | 审批、干预、反馈、中断和修改后批准 |
| `Custom` | `custom` | `JsonElement?` | 集成专属能力，键名不限，可使用 `JsonSerializer.SerializeToElement(...)` 构建 |

协议层面的概念和使用模式见[能力](https://docs.ag-ui.com/concepts/capabilities.md)。

## 序列化

所有协议类型都注册在 `AGUIJsonSerializerContext` 中，它是源生成器生成的 `JsonSerializerContext`。在对 AOT 敏感的代码中序列化协议类型时，请使用它。

```csharp theme={null}
var json = JsonSerializer.Serialize(
    input,
    AGUIJsonSerializerContext.Default.RunAgentInput);
```


本文档使用开发者文档平台 [Mintlify](https://mintlify.com) 构建和托管。