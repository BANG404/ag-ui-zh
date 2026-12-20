# 事件

> 智能体与用户交互协议 Python SDK 的事件参考

# 事件

智能体与用户交互协议 Python SDK 采用事件驱动的流式架构。事件是智能体与前端通信的基本单位。本节介绍事件类型及其属性。

## EventType 枚举

`from ag_ui.core import EventType`

`EventType` 枚举定义系统中所有可能的事件类型。

```python theme={null}
class EventType(str, Enum):
    TEXT_MESSAGE_START = "TEXT_MESSAGE_START"
    TEXT_MESSAGE_CONTENT = "TEXT_MESSAGE_CONTENT"
    TEXT_MESSAGE_END = "TEXT_MESSAGE_END"
    TOOL_CALL_START = "TOOL_CALL_START"
    TOOL_CALL_ARGS = "TOOL_CALL_ARGS"
    TOOL_CALL_END = "TOOL_CALL_END"
    TOOL_CALL_RESULT = "TOOL_CALL_RESULT"
    STATE_SNAPSHOT = "STATE_SNAPSHOT"
    STATE_DELTA = "STATE_DELTA"
    MESSAGES_SNAPSHOT = "MESSAGES_SNAPSHOT"
    ACTIVITY_SNAPSHOT = "ACTIVITY_SNAPSHOT"
    ACTIVITY_DELTA = "ACTIVITY_DELTA"
    RAW = "RAW"
    CUSTOM = "CUSTOM"
    RUN_STARTED = "RUN_STARTED"
    RUN_FINISHED = "RUN_FINISHED"
    RUN_ERROR = "RUN_ERROR"
    STEP_STARTED = "STEP_STARTED"
    STEP_FINISHED = "STEP_FINISHED"
    REASONING_START = "REASONING_START"
    REASONING_MESSAGE_START = "REASONING_MESSAGE_START"
    REASONING_MESSAGE_CONTENT = "REASONING_MESSAGE_CONTENT"
    REASONING_MESSAGE_END = "REASONING_MESSAGE_END"
    REASONING_MESSAGE_CHUNK = "REASONING_MESSAGE_CHUNK"
    REASONING_END = "REASONING_END"
    REASONING_ENCRYPTED_VALUE = "REASONING_ENCRYPTED_VALUE"
    SUBAGENT_STARTED = "SUBAGENT_STARTED"
    SUBAGENT_FINISHED = "SUBAGENT_FINISHED"
    SUBAGENT_ERROR = "SUBAGENT_ERROR"
```

## BaseEvent

`from ag_ui.core import BaseEvent`

所有事件都继承自 `BaseEvent` 类，它提供各类事件共用的属性。

```python theme={null}
class BaseEvent(ConfiguredBaseModel):
    type: EventType
    timestamp: Optional[int] = None
    raw_event: Optional[Any] = None
    metadata: Optional[Dict[str, Any]] = None
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `type` | `EventType` | 事件类型（联合类型的判别字段） |
| `timestamp` | `Optional[int]` | 事件创建时的时间戳 |
| `raw_event` | `Optional[Any]` | 若事件经过转换，则为原始事件数据 |
| `metadata` | `Optional[Dict[str, Any]]` | 附加到事件的额外信息 |

`metadata` 的键名不限，值可为任意 JSON 值，包括 `None`。对象可以缺省，但存在时不能为 `None`。显式的 `null` 会被读作缺省，因此普通的 `model_dump_json()` 可以往返转换。`EventEncoder` 使用 `exclude_none=True`，传输时会省略缺省对象，不会输出 `null`。`ag-ui` 键保留给 AG-UI 自用。

## 生命周期事件

这些事件表示智能体运行的生命周期。

### RunStartedEvent

`from ag_ui.core import RunStartedEvent`

表示智能体开始运行。

```python theme={null}
class RunStartedEvent(BaseEvent):
    type: Literal[EventType.RUN_STARTED]
    thread_id: str
    run_id: str
    parent_run_id: Optional[str] = None
    input: Optional[RunAgentInput] = None
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `thread_id` | `str` | 会话线程 ID |
| `run_id` | `str` | 智能体运行 ID |
| `parent_run_id` | `Optional[str]` | （可选）用于分支或回溯的谱系指针。若存在，则指向同一线程中此前的某次运行 |
| `input` | `Optional[RunAgentInput]` | （可选）本次运行实际发送给智能体的输入数据，可能省略已在历史中的消息 |

### TokenUsage

`from ag_ui.core import TokenUsage`

运行终止事件携带的可复用令牌用量统计。该结构**仅**包含提供商和模型标签及令牌计数，不含提示词、补全内容、消息或标识符。计数遵循协议的[统计规则](https://docs.ag-ui.com/spec/1.0/events/lifecycle.md#token-usage)。输入和输出计数为总量，缓存与推理计数已计入其中，无需另加。

```python theme={null}
class TokenUsage(ConfiguredBaseModel):
    provider: Optional[str] = None
    model: Optional[str] = None
    input_tokens: Optional[int] = None
    output_tokens: Optional[int] = None
    total_tokens: Optional[int] = None
    reasoning_tokens: Optional[int] = None
    cached_input_tokens: Optional[int] = None
    cache_write_input_tokens: Optional[int] = None
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `provider` | `Optional[str]` | 报告用量的提供商（例如 `openai`） |
| `model` | `Optional[str]` | 产生用量的模型 |
| `input_tokens` | `Optional[int]` | 全部输入令牌，包括缓存读写 |
| `output_tokens` | `Optional[int]` | 全部输出令牌，包括推理 |
| `total_tokens` | `Optional[int]` | `input_tokens` 与 `output_tokens` 之和 |
| `reasoning_tokens` | `Optional[int]` | 用于推理的输出令牌，计入 `output_tokens` |
| `cached_input_tokens` | `Optional[int]` | 从提示词缓存读取的输入令牌，计入 `input_tokens` |
| `cache_write_input_tokens` | `Optional[int]` | 写入提示词缓存的输入令牌，计入 `input_tokens` |

### RunFinishedEvent

`from ag_ui.core import RunFinishedEvent`

表示智能体成功完成运行。

```python theme={null}
class RunFinishedEvent(BaseEvent):
    type: Literal[EventType.RUN_FINISHED]
    thread_id: str
    run_id: str
    result: Optional[Any] = None
    usage: Optional[List[TokenUsage]] = None
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `thread_id` | `str` | 会话线程 ID |
| `run_id` | `str` | 智能体运行 ID |
| `result` | `Optional[Any]` | 智能体运行的结果数据 |
| `usage` | `Optional[List[TokenUsage]]` | 本次运行按提供商和模型组合统计的令牌用量（若已报告） |

### RunErrorEvent

`from ag_ui.core import RunErrorEvent`

表示智能体运行期间出错。

```python theme={null}
class RunErrorEvent(BaseEvent):
    type: Literal[EventType.RUN_ERROR]
    message: str
    code: Optional[str] = None
    usage: Optional[List[TokenUsage]] = None
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `message` | `str` | 错误消息 |
| `code` | `Optional[str]` | 错误码 |
| `usage` | `Optional[List[TokenUsage]]` | 已完成的模型调用所产生的部分令牌用量 |

### StepStartedEvent

`from ag_ui.core import StepStartedEvent`

表示智能体运行中的某个步骤开始。

```python theme={null}
class StepStartedEvent(BaseEvent):
    type: Literal[EventType.STEP_STARTED]
    step_name: str
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `step_name` | `str` | 步骤名称 |

### StepFinishedEvent

`from ag_ui.core import StepFinishedEvent`

表示智能体运行中的某个步骤完成。

```python theme={null}
class StepFinishedEvent(BaseEvent):
    type: Literal[EventType.STEP_FINISHED]
    step_name: str
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `step_name` | `str` | 步骤名称 |

## 文本消息事件

这些事件表示会话中文本消息的生命周期。

### TextMessageStartEvent

`from ag_ui.core import TextMessageStartEvent`

表示一条文本消息开始。

```python theme={null}
class TextMessageStartEvent(BaseEvent):
    type: Literal[EventType.TEXT_MESSAGE_START]
    message_id: str
    role: Literal["assistant"]
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `message_id` | `str` | 消息的唯一标识符 |
| `role` | `Literal["assistant"]` | 角色始终为 "assistant" |

### TextMessageContentEvent

`from ag_ui.core import TextMessageContentEvent`

表示流式文本消息中的一个内容片段。

```python theme={null}
class TextMessageContentEvent(BaseEvent):
    type: Literal[EventType.TEXT_MESSAGE_CONTENT]
    message_id: str
    delta: str  # Non-empty string

    def model_post_init(self, __context):
        if len(self.delta) == 0:
            raise ValueError("Delta must not be an empty string")
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `message_id` | `str` | 与 TextMessageStartEvent 中的 ID 一致 |
| `delta` | `str` | 文本内容片段（非空） |

### TextMessageEndEvent

`from ag_ui.core import TextMessageEndEvent`

表示一条文本消息结束。

```python theme={null}
class TextMessageEndEvent(BaseEvent):
    type: Literal[EventType.TEXT_MESSAGE_END]
    message_id: str
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `message_id` | `str` | 与 TextMessageStartEvent 中的 ID 一致 |

## 工具调用事件

这些事件表示智能体发起的工具调用的生命周期。

### ToolCallStartEvent

`from ag_ui.core import ToolCallStartEvent`

表示工具调用开始。

```python theme={null}
class ToolCallStartEvent(BaseEvent):
    type: Literal[EventType.TOOL_CALL_START]
    tool_call_id: str
    tool_call_name: str
    parent_message_id: Optional[str] = None
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `tool_call_id` | `str` | 工具调用的唯一标识符 |
| `tool_call_name` | `str` | 被调用的工具名称 |
| `parent_message_id` | `Optional[str]` | 父消息 ID |

### ToolCallArgsEvent

`from ag_ui.core import ToolCallArgsEvent`

表示工具调用的一个参数数据片段。

```python theme={null}
class ToolCallArgsEvent(BaseEvent):
    type: Literal[EventType.TOOL_CALL_ARGS]
    tool_call_id: str
    delta: str
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `tool_call_id` | `str` | 与 ToolCallStartEvent 中的 ID 一致 |
| `delta` | `str` | 参数数据片段 |

### ToolCallEndEvent

`from ag_ui.core import ToolCallEndEvent`

表示工具调用结束。

```python theme={null}
class ToolCallEndEvent(BaseEvent):
    type: Literal[EventType.TOOL_CALL_END]
    tool_call_id: str
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `tool_call_id` | `str` | 与 ToolCallStartEvent 中的 ID 一致 |

### ToolCallResultEvent

`from ag_ui.core import ToolCallResultEvent`

提供工具调用的执行结果。

```python theme={null}
class ToolCallResultEvent(BaseEvent):
    message_id: str
    type: Literal[EventType.TOOL_CALL_RESULT]
    tool_call_id: str
    content: str
    role: Optional[Literal["tool"]] = None
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `message_id` | `str` | 此结果所属的会话消息 ID |
| `tool_call_id` | `str` | 与对应 ToolCallStartEvent 中的 ID 一致 |
| `content` | `str` | 工具执行的实际结果或输出内容 |
| `role` | `Optional[Literal["tool"]]` | 可选的角色标识符，工具结果通常为 "tool" |

## 状态管理事件

这些事件用于管理智能体状态。

### StateSnapshotEvent

`from ag_ui.core import StateSnapshotEvent`

提供智能体状态的完整快照。

```python theme={null}
class StateSnapshotEvent(BaseEvent):
    type: Literal[EventType.STATE_SNAPSHOT]
    snapshot: State
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `snapshot` | `State` | 完整状态快照 |

### StateDeltaEvent

`from ag_ui.core import StateDeltaEvent`

使用 JSON Patch 局部更新智能体状态。

```python theme={null}
class StateDeltaEvent(BaseEvent):
    type: Literal[EventType.STATE_DELTA]
    delta: List[Any]  # JSON Patch (RFC 6902)
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `delta` | `List[Any]` | JSON Patch 操作数组 |

### MessagesSnapshotEvent

`from ag_ui.core import MessagesSnapshotEvent`

提供会话中所有消息的快照。

```python theme={null}
class MessagesSnapshotEvent(BaseEvent):
    type: Literal[EventType.MESSAGES_SNAPSHOT]
    messages: List[Message]
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `messages` | `List[Message]` | 消息对象数组 |

### ActivitySnapshotEvent

`from ag_ui.core import ActivitySnapshotEvent`

提供一条活动消息的完整快照。

```python theme={null}
class ActivitySnapshotEvent(BaseEvent):
    type: Literal[EventType.ACTIVITY_SNAPSHOT]
    message_id: str
    activity_type: str
    content: Any
    replace: bool = True
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `message_id` | `str` | 目标 `ActivityMessage` 的标识符 |
| `activity_type` | `str` | 活动判别值，例如 `"PLAN"` 或 `"SEARCH"` |
| `content` | `Any` | 描述完整活动状态的结构化数据 |
| `replace` | `bool`（默认为 `True`） | 设为 `False` 时，若已有相同 ID 的消息，则忽略快照 |

### ActivityDeltaEvent

`from ag_ui.core import ActivityDeltaEvent`

使用 JSON Patch 增量更新活动快照。

```python theme={null}
class ActivityDeltaEvent(BaseEvent):
    type: Literal[EventType.ACTIVITY_DELTA]
    message_id: str
    activity_type: str
    patch: List[Any]
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `message_id` | `str` | 目标 `ActivityMessage` 的标识符 |
| `activity_type` | `str` | 与最新快照一致的活动判别值 |
| `patch` | `List[Any]` | 应用于结构化活动内容的 JSON Patch 操作 |

## 特殊事件

### RawEvent

`from ag_ui.core import RawEvent`

用于透传外部系统的事件。

```python theme={null}
class RawEvent(BaseEvent):
    type: Literal[EventType.RAW]
    event: Any
    source: Optional[str] = None
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `event` | `Any` | 原始事件数据 |
| `source` | `Optional[str]` | 事件来源 |

### CustomEvent

`from ag_ui.core import CustomEvent`

用于应用专属的自定义事件。

```python theme={null}
class CustomEvent(BaseEvent):
    type: Literal[EventType.CUSTOM]
    name: str
    value: Any
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `name` | `str` | 自定义事件名称 |
| `value` | `Any` | 事件关联的值 |

## 推理事件

这些事件表示智能体内部推理或思考过程的生命周期。智能体可以通过推理事件向前端展示内部思考过程，并创建以 `"reasoning"` 为角色保存在消息历史中的 `ReasoningMessage` 对象。

### ReasoningStartEvent

`from ag_ui.core import ReasoningStartEvent`

表示推理阶段开始。此透传事件会通知订阅者，但不会创建消息。

```python theme={null}
class ReasoningStartEvent(BaseEvent):
    type: Literal[EventType.REASONING_START]
    message_id: str
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `message_id` | `str` | 推理阶段标识符 |

### ReasoningMessageStartEvent

`from ag_ui.core import ReasoningMessageStartEvent`

表示推理消息开始，在消息历史中新建 `ReasoningMessage`。

```python theme={null}
class ReasoningMessageStartEvent(BaseEvent):
    type: Literal[EventType.REASONING_MESSAGE_START]
    message_id: str
    role: Literal["reasoning"]
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `message_id` | `str` | 消息的唯一标识符 |
| `role` | `Literal["reasoning"]` | 角色始终为 "reasoning" |

### ReasoningMessageContentEvent

`from ag_ui.core import ReasoningMessageContentEvent`

表示流式推理消息中的一个内容片段。

```python theme={null}
class ReasoningMessageContentEvent(BaseEvent):
    type: Literal[EventType.REASONING_MESSAGE_CONTENT]
    message_id: str
    delta: str
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `message_id` | `str` | 与 ReasoningMessageStartEvent 中的 ID 一致 |
| `delta` | `str` | 推理内容片段 |

### ReasoningMessageEndEvent

`from ag_ui.core import ReasoningMessageEndEvent`

表示推理消息结束。

```python theme={null}
class ReasoningMessageEndEvent(BaseEvent):
    type: Literal[EventType.REASONING_MESSAGE_END]
    message_id: str
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `message_id` | `str` | 与 ReasoningMessageStartEvent 中的 ID 一致 |

### ReasoningMessageChunkEvent

`from ag_ui.core import ReasoningMessageChunkEvent`

用于完整推理消息的便捷事件，无需手动发出 `ReasoningMessageStart` / `ReasoningMessageEnd`。

```python theme={null}
class ReasoningMessageChunkEvent(BaseEvent):
    type: Literal[EventType.REASONING_MESSAGE_CHUNK]
    message_id: Optional[str] = None  # required on first chunk for a message
    delta: Optional[str] = None
```

行为

* 便捷用法：部分消费方（例如 JS/TS 客户端）会自动将分块事件展开为标准的开始、内容、结束序列。
* 首个片段要求：每条消息的首个片段都必须包含 `message_id`。
* 流式传输：具有相同 `message_id` 的后续片段对应各段内容。支持展开的客户端会在完成时隐式结束。

### ReasoningEndEvent

`from ag_ui.core import ReasoningEndEvent`

表示推理阶段结束。此透传事件会通知订阅者，但不会修改消息。

```python theme={null}
class ReasoningEndEvent(BaseEvent):
    type: Literal[EventType.REASONING_END]
    message_id: str
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `message_id` | `str` | 推理阶段标识符 |

### ReasoningEncryptedValueEvent

`from ag_ui.core import ReasoningEncryptedValueEvent`

为消息或工具调用附加加密值。发出此事件后，系统按 `entity_id` 找到对应实体并设置其 `encrypted_value` 字段。

```python theme={null}
ReasoningEncryptedValueSubtype = Literal["tool-call", "message"]

class ReasoningEncryptedValueEvent(BaseEvent):
    type: Literal[EventType.REASONING_ENCRYPTED_VALUE]
    subtype: ReasoningEncryptedValueSubtype
    entity_id: str
    encrypted_value: str
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `subtype` | `ReasoningEncryptedValueSubtype` | 此值所属实体的类型 |
| `entity_id` | `str` | 待附加值的工具调用或消息 ID |
| `encrypted_value` | `str` | 要附加至实体的加密值 |

## 子智能体事件

这些事件表示智能体已将任务委派给子智能体，前端可据此标明输出来自哪个子智能体。大多数其他事件类型通过可选的 `subagent_run_id` 传递归属信息。

`subagent_run_id` 标识**一次调用**，同一子智能体运行两次会得到不同的值，无法用它标识可复用的子智能体定义。完整模型见[子智能体](https://docs.ag-ui.com/concepts/subagents.md)。

Python 字段名使用 snake_case，传输时序列化为 camelCase，因此 `subagent_run_id` 在 JSON 中表示为 `subagentRunId`。

### SubagentStartedEvent

`from ag_ui.core import SubagentStartedEvent`

宣告一次新的子智能体调用，并指定显示名称。

```python theme={null}
class SubagentStartedEvent(BaseEvent):
    type: Literal[EventType.SUBAGENT_STARTED]
    subagent_run_id: str
    name: str
    description: Optional[str] = None
    parent_subagent_run_id: Optional[str] = None
    parent_tool_call_id: Optional[str] = None
    parent_message_id: Optional[str] = None
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `subagent_run_id` | `str` | 本次调用的不透明标识符 |
| `name` | `str` | 声明的子智能体名称或类型，用于显示 |
| `description` | `str` | 可选的描述 |
| `parent_subagent_run_id` | `str` | 可选的上级子智能体，用于嵌套场景 |
| `parent_tool_call_id` | `str` | 可选的创建此子智能体的工具调用 |
| `parent_message_id` | `str` | 可选的包含该工具调用的消息 |

### SubagentFinishedEvent

`from ag_ui.core import SubagentFinishedEvent`

标记子智能体调用完成。

```python theme={null}
class SubagentFinishedEvent(BaseEvent):
    type: Literal[EventType.SUBAGENT_FINISHED]
    subagent_run_id: str
    result: Optional[Any] = None
    outcome: Optional[SubagentFinishedOutcome] = None
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `subagent_run_id` | `str` | 与 `SubagentStartedEvent` 中的 ID 一致 |
| `result` | `Any` | 可选的数据，与 `RunFinishedEvent.result` 对应 |
| `outcome` | `Optional[SubagentFinishedOutcome]` | 由 `SubagentFinishedSuccessOutcome` 和 `SubagentFinishedSuspendedOutcome`（可带 `interrupt_ids`）组成的可辨识联合类型。按旧版语义，`None` 表示成功。挂起表示已保存子智能体检查点，正在等待外部输入。`interrupt_ids` 列出运行级中断，收到相应答复后即可恢复。 |

### SubagentErrorEvent

`from ag_ui.core import SubagentErrorEvent`

标记子智能体调用失败。

```python theme={null}
class SubagentErrorEvent(BaseEvent):
    type: Literal[EventType.SUBAGENT_ERROR]
    subagent_run_id: str
    message: str
    code: Optional[str] = None
```

| 属性 | 类型 | 说明 |
| - | - | - |
| `subagent_run_id` | `str` | 与 `SubagentStartedEvent` 中的 ID 一致 |
| `message` | `str` | 便于阅读的错误消息 |
| `code` | `str` | 可选的错误码 |

### 其他事件的归属

多数事件类型接受可选的 `subagent_run_id`。没有此字段的事件归属于父智能体，因此从未设置此字段的流与引入子智能体之前的行为一致。

`RunStartedEvent`、`RunFinishedEvent` 和 `RunErrorEvent` 描述整次运行，不能指定归属。`MessagesSnapshotEvent` 则按消息携带归属信息。

`StateSnapshotEvent` 和 `StateDeltaEvent` 可以标注归属，用来记录哪个子智能体产生了更新，并不代表状态所有权。状态的作用域仍是整次运行，所有快照和增量都应用到该次运行唯一的状态文档。

## 已弃用事件

> [!WARNING]
>
> `THINKING_*` 事件已弃用，将在 1.0.0 版本中移除。
> 新实现应改用 `REASONING_*` 事件。

### 思考事件（已弃用）

以下事件类型已弃用。

| 已弃用事件 | 替代项 |
| - | - |
| `THINKING_START` | `REASONING_START` |
| `THINKING_END` | `REASONING_END` |
| `THINKING_TEXT_MESSAGE_START` | `REASONING_MESSAGE_START` |
| `THINKING_TEXT_MESSAGE_CONTENT` | `REASONING_MESSAGE_CONTENT` |
| `THINKING_TEXT_MESSAGE_END` | `REASONING_MESSAGE_END` |

详细迁移指引见[推理迁移](https://docs.ag-ui.com/concepts/reasoning.md#migration-from-thinking-events)。

## 事件判别

`from ag_ui.core import Event`

SDK 使用 Pydantic 的可辨识联合类型验证事件。

```python theme={null}
Event = Annotated[
    Union[
        TextMessageStartEvent,
        TextMessageContentEvent,
        TextMessageEndEvent,
        ToolCallStartEvent,
        ToolCallArgsEvent,
        ToolCallEndEvent,
        ToolCallResultEvent,
        StateSnapshotEvent,
        StateDeltaEvent,
        MessagesSnapshotEvent,
        ActivitySnapshotEvent,
        ActivityDeltaEvent,
        RawEvent,
        CustomEvent,
        RunStartedEvent,
        RunFinishedEvent,
        RunErrorEvent,
        StepStartedEvent,
        StepFinishedEvent,
        ReasoningStartEvent,
        ReasoningMessageStartEvent,
        ReasoningMessageContentEvent,
        ReasoningMessageEndEvent,
        ReasoningMessageChunkEvent,
        ReasoningEndEvent,
        ReasoningEncryptedValueEvent,
    ],
    Field(discriminator="type")
]
```

这既支持运行时事件验证，也支持开发时类型检查。

### TextMessageChunkEvent

用于完整文本消息的便捷事件，无需手动发出 `TextMessageStart` / `TextMessageEnd`。

```python theme={null}
from ag_ui.core import TextMessageChunkEvent

class TextMessageChunkEvent(BaseEvent):
    type: Literal[EventType.TEXT_MESSAGE_CHUNK]
    message_id: Optional[str] = None  # required on first chunk for a message
    role: Optional[TextMessageRole] = None  # defaults to "assistant" in JS client
    delta: Optional[str] = None
```

行为

* 便捷用法：部分消费方（例如 JS/TS 客户端）会自动将分块事件展开为标准的开始、内容、结束序列，因此生产者使用片段时可以省略显式的开始和结束事件。
* 首个片段要求：每条消息的首个片段都必须包含 `message_id`。
* 流式传输：具有相同 `message_id` 的后续片段对应各段内容。支持展开的客户端会在完成时隐式结束。

### ToolCallChunkEvent

用于工具调用的便捷事件，无需手动发出 `ToolCallStart` / `ToolCallEnd`。

```python theme={null}
from ag_ui.core import ToolCallChunkEvent

class ToolCallChunkEvent(BaseEvent):
    type: Literal[EventType.TOOL_CALL_CHUNK]
    tool_call_id: Optional[str] = None      # required on first chunk
    tool_call_name: Optional[str] = None    # required on first chunk
    parent_message_id: Optional[str] = None
    delta: Optional[str] = None
```

行为

* 便捷用法：消费方可将片段序列展开为标准的开始、参数、结束三段式序列（JS/TS 客户端会自动展开）。
* 首个片段要求：首个片段必须同时包含 `tool_call_id` 和 `tool_call_name`。
* 流式传输：具有相同 `tool_call_id` 的后续片段对应各段参数。支持展开的客户端会在完成时隐式结束。


本文档使用开发者文档平台 [Mintlify](https://mintlify.com) 构建和托管。