# 类型

> 智能体与用户交互协议 Python SDK 的核心类型参考

# 核心类型

智能体与用户交互协议 Python SDK 建立在一组核心类型之上。这些类型表示整个系统使用的基本结构。本页介绍这些类型及其属性。

## RunAgentInput

`from ag_ui.core import RunAgentInput`

运行智能体的输入参数。在 HTTP API 中，它是 `POST` 请求的正文。

`tools` 包含客户端为本次运行提供的工具。后端定义的工具应保留在后端智能体或框架配置中，可通过智能体能力单独声明。

```python theme={null}
class RunAgentInput(ConfiguredBaseModel):
    thread_id: str
    run_id: str
    parent_run_id: Optional[str] = None
    state: Any = None  # optional: absent means "no state"; a bare null reads as absent
    messages: List[Message]
    tools: List[Tool]
    context: List[Context]
    forwarded_props: Any
    resume: Optional[List[ResumeEntry]] = None
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `thread_id` | `str` | 会话线程 ID |
| `run_id` | `str` | 当前运行 ID |
| `parent_run_id` | `Optional[str]` | （可选）发起本次运行的上级运行 ID |
| `state` | `Any` | （可选）智能体当前状态。缺省表示“无状态”，单独的 `null` 也会被视为缺省 |
| `messages` | `List[Message]` | 会话消息列表 |
| `tools` | `List[Tool]` | 客户端为本次运行提供的可用工具 |
| `context` | `List[Context]` | 提供给智能体的上下文对象列表 |
| `forwarded_props` | `Any` | 转发给智能体的附加属性 |
| `resume` | `Optional[List[ResumeEntry]]` | 逐个中断的响应，用于恢复以中断结果结束的运行 |

## ResumeEntry

`from ag_ui.core import ResumeEntry`

`RunAgentInput.resume` 中对上次运行某个中断的单条响应。完整的恢复契约见[中断](https://docs.ag-ui.com/concepts/interrupts.md#resuming-a-run)。

```python theme={null}
class ResumeEntry(GeneratedBaseModel):
    interrupt_id: str
    status: ResumeStatus  # "resolved" | "cancelled"
    payload: Optional[Any] = None
    metadata: Optional[Metadata] = None
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `interrupt_id` | `str` | 此条目响应的中断 ID |
| `status` | `ResumeStatus` | 用户已回复时为 `"resolved"`，放弃时为 `"cancelled"` |
| `payload` | `Optional[Any]` | 响应本身，按中断的 `response_schema` 验证 |
| `metadata` | `Optional[Dict[str, Any]]` | 响应的封装数据，如签名和路由键，不包含答案本身 |

`metadata` 遵循协议其他元数据的约定。键名不限，值可为任意 JSON 值，包括 `None`。传输时，整体可缺省或为映射，但不能为 `null`。`ag-ui` 为保留键。恢复条目是请求字段，不接收合并内容，详见[元数据](https://docs.ag-ui.com/concepts/metadata.md#resume-entries)。

## 消息类型

SDK 提供多种消息类型，表示系统中的不同消息。

> [!NOTE]
>
> 每种消息类型均可携带 `metadata` 对象（`Optional[Dict[str, Any]]`），
> `ToolCall` 也一样。为简洁起见，
> 下方各类型的表格均省略这两处字段。键名不限，值可为任意 JSON 值，
> 包括 `None`。对象本身可以缺省，但不能为 `None`。
> `ag-ui` 键保留给 AG-UI 自用。根据事件
> 构建消息时，元数据会逐步累积，工具调用事件的元数据则累积到
> 工具调用本身。合并规则见[元数据](https://docs.ag-ui.com/concepts/metadata.md)。

### 角色

`from ag_ui.core import Role`

表示消息发送者可选的角色。

```python theme={null}
Role = Literal["developer", "system", "assistant", "user", "tool", "activity", "reasoning"]
```

### DeveloperMessage

`from ag_ui.core import DeveloperMessage`

表示来自开发者的消息。

```python theme={null}
class DeveloperMessage(BaseMessage):
    role: Literal["developer"]
    content: str
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `id` | `str` | 消息的唯一标识符 |
| `role` | `Literal["developer"]` | 消息发送者角色，固定为 "developer" |
| `content` | `str` | 消息的文本内容（必填） |
| `name` | `Optional[str]` | 可选的发送者名称 |

### SystemMessage

`from ag_ui.core import SystemMessage`

表示系统消息。

```python theme={null}
class SystemMessage(BaseMessage):
    role: Literal["system"]
    content: str
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `id` | `str` | 消息的唯一标识符 |
| `role` | `Literal["system"]` | 消息发送者角色，固定为 "system" |
| `content` | `str` | 消息的文本内容（必填） |
| `name` | `Optional[str]` | 可选的发送者名称 |

### AssistantMessage

`from ag_ui.core import AssistantMessage`

表示来自助手的消息。

```python theme={null}
class AssistantMessage(BaseMessage):
    role: Literal["assistant"]
    content: Optional[str] = None
    tool_calls: Optional[List[ToolCall]] = None
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `id` | `str` | 消息的唯一标识符 |
| `role` | `Literal["assistant"]` | 消息发送者角色，固定为 "assistant" |
| `content` | `Optional[str]` | 消息的文本内容 |
| `name` | `Optional[str]` | 发送者名称 |
| `tool_calls` | `Optional[List[ToolCall]]` | 此消息发起的工具调用 |

### UserMessage

`from ag_ui.core import UserMessage`

表示来自用户的消息。

```python theme={null}
class UserMessage(BaseMessage):
    role: Literal["user"]
    content: Union[str, List["ContentPart"]]
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `id` | `str` | 消息的唯一标识符 |
| `role` | `Literal["user"]` | 消息发送者角色，固定为 "user" |
| `content` | `Union[str, List["ContentPart"]]` | 纯文本字符串或有序的多模态片段列表 |
| `name` | `Optional[str]` | 可选的发送者名称 |

### PartSource

表示非文本片段的提供方式。

```python theme={null}
PartSource = Annotated[
    Union[DataSource, UrlSource, FileSource],
    Field(discriminator="type"),
]

class DataSource(ConfiguredBaseModel):
    type: Literal["data"]
    value: str
    mime_type: str

class UrlSource(ConfiguredBaseModel):
    type: Literal["url"]
    value: str
    mime_type: Optional[str] = None

class FileSource(ConfiguredBaseModel):
    type: Literal["file"]
    value: str  # the handle, exactly as the provider issued it
    provider: Optional[str] = None  # who issued it, e.g. "openai", "anthropic", "google"
    mime_type: Optional[str] = None
```

`FileSource` 指向已存放在模型提供商处的字节数据，例如 OpenAI 或 Anthropic 文件 ID、Gemini 文件 URI。系统不会拉取数据，`value` 是不透明值。智能体会将它交给对应提供商或丢弃该片段，绝不会将它视为 URL。

### TextPart

表示用户消息或工具结果中的文本片段。

```python theme={null}
class TextPart(ConfiguredBaseModel):
    type: Literal["text"]
    id: Optional[str] = None
    text: str
    metadata: Optional[Any] = None
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `type` | `Literal["text"]` | 标识片段类型 |
| `id` | `Optional[str]` | 标识消息内的片段 |
| `text` | `str` | 文本内容 |
| `metadata` | `Optional[Any]` | 片段的附加信息，例如搜索结果的来源和标题 |

### BinaryInputContent

表示图像、音频或文件等二进制数据。

```python theme={null}
class BinaryInputContent(ConfiguredBaseModel):
    type: Literal["binary"]
    mime_type: str
    id: Optional[str] = None
    url: Optional[str] = None
    data: Optional[str] = None
    filename: Optional[str] = None
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `type` | `Literal["binary"]` | 标识片段类型 |
| `mime_type` | `str` | MIME 类型，例如 `"image/png"` |
| `id` | `Optional[str]` | 对先前上传内容的引用 |
| `url` | `Optional[str]` | 可获取内容的远程 URL |
| `data` | `Optional[str]` | Base64 编码的内容 |
| `filename` | `Optional[str]` | 可选的文件名提示 |

> **验证**：必须至少提供 `id`、`url` 或 `data` 中的一项。
>
> **已弃用**：`BinaryInputContent` 仍作为临时兼容
> 模型保留。优先使用下方的模态专属片段。

### ImagePart / AudioPart / VideoPart / DocumentPart

```python theme={null}
class ImagePart(ConfiguredBaseModel):
    type: Literal["image"]
    id: Optional[str] = None
    source: PartSource
    metadata: Optional[Any] = None

class AudioPart(ConfiguredBaseModel):
    type: Literal["audio"]
    id: Optional[str] = None
    source: PartSource
    metadata: Optional[Any] = None

class VideoPart(ConfiguredBaseModel):
    type: Literal["video"]
    id: Optional[str] = None
    source: PartSource
    metadata: Optional[Any] = None

class DocumentPart(ConfiguredBaseModel):
    type: Literal["document"]
    id: Optional[str] = None
    source: PartSource
    metadata: Optional[Any] = None
```

### ToolMessage

`from ag_ui.core import ToolMessage`

表示来自工具的消息。

```python theme={null}
class ToolMessage(ConfiguredBaseModel):
    id: str
    role: Literal["tool"]
    content: Union[str, List[ContentPart]]
    tool_call_id: str
    error: Optional[str] = None
    encrypted_value: Optional[str] = None
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `id` | `str` | 消息的唯一标识符 |
| `content` | `str` | 消息的文本内容 |
| `role` | `Literal["tool"]` | 消息发送者角色，固定为 "tool" |
| `tool_call_id` | `str` | 此消息响应的工具调用 ID |
| `error` | `Optional[str]` | 工具调用失败时的错误消息 |
| `encrypted_value` | `Optional[str]` | 通过签名附加的可选加密值 |

### ActivityMessage

`from ag_ui.core import ActivityMessage`

表示在聊天消息之间发出的结构化活动进度。

```python theme={null}
class ActivityMessage(ConfiguredBaseModel):
    id: str
    role: Literal["activity"]
    activity_type: str
    content: Dict[str, Any]
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `id` | `str` | 活动消息的唯一标识符 |
| `role` | `Literal["activity"]` | 用于标识活动消息的固定判别值 |
| `activity_type` | `str` | 用于选择渲染器的活动判别值 |
| `content` | `Dict[str, Any]` | 表示活动状态的结构化数据 |

### ReasoningMessage

`from ag_ui.core import ReasoningMessage`

表示智能体内部思考过程中的推理或思考消息。

```python theme={null}
class ReasoningMessage(ConfiguredBaseModel):
    id: str
    role: Literal["reasoning"]
    content: str
    encrypted_value: Optional[str] = None
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `id` | `str` | 推理消息的唯一标识符 |
| `role` | `Literal["reasoning"]` | 用于标识推理角色的固定判别值 |
| `content` | `str` | 推理或思考内容 |
| `encrypted_value` | `Optional[str]` | 通过签名附加的可选加密值 |

### 消息

`from ag_ui.core import Message`

联合类型，表示系统中的任意一种消息。

```python theme={null}
Message = Annotated[
    Union[
        DeveloperMessage,
        SystemMessage,
        AssistantMessage,
        UserMessage,
        ToolMessage,
        ActivityMessage,
        ReasoningMessage,
    ],
    Field(discriminator="role")
]
```

### ToolCall

`from ag_ui.core import ToolCall`

表示智能体发起的工具调用。

```python theme={null}
class ToolCall(ConfiguredBaseModel):
    id: str
    type: Literal["function"]
    function: FunctionCall
    encrypted_value: Optional[str] = None
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `id` | `str` | 工具调用的唯一标识符 |
| `type` | `Literal["function"]` | 工具调用类型，始终为 "function" |
| `function` | `FunctionCall` | 被调用函数的详细信息 |
| `encrypted_value` | `Optional[str]` | 通过签名附加的可选加密值 |

#### FunctionCall

`from ag_ui.core import FunctionCall`

表示工具调用中的函数名和参数。

```python theme={null}
class FunctionCall(ConfiguredBaseModel):
    name: str
    arguments: str
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `name` | `str` | 要调用的函数名称 |
| `arguments` | `str` | 以 JSON 编码的函数参数字符串 |

## 上下文

`from ag_ui.core import Context`

表示提供给智能体的一条上下文信息。

```python theme={null}
class Context(ConfiguredBaseModel):
    description: str
    value: str
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `description` | `str` | 此上下文含义的说明 |
| `value` | `str` | 实际的上下文值 |

## 工具

`from ag_ui.core import Tool`

定义智能体可以调用的工具。

```python theme={null}
class Tool(ConfiguredBaseModel):
    name: str
    description: str
    parameters: Any  # JSON Schema
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `name` | `str` | 工具名称 |
| `description` | `str` | 工具功能说明 |
| `parameters` | `Any` | 定义工具参数的 JSON Schema |

## 状态

`from ag_ui.core import State`

表示智能体执行期间的状态。

```python theme={null}
State = Any
```

状态类型灵活，可以保存智能体实现所需的任意数据结构。


本文档使用开发者文档平台 [Mintlify](https://mintlify.com) 构建和托管。