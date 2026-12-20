# 概览

> 智能体与用户交互协议的事件编码参考

```bash theme={null}
pip install ag-ui-protocol
```

# 事件编码器

智能体与用户交互协议以流式方式将事件从智能体发送到客户端。`EventEncoder` 类可将事件编码为能通过 HTTP 发送的格式。

## EventEncoder

`from ag_ui.encoder import EventEncoder`

`EventEncoder` 类负责将 `BaseEvent` 对象编码为可传输至客户端的字符串。

```python theme={null}
from ag_ui.core import BaseEvent
from ag_ui.encoder import EventEncoder

# Initialize the encoder
encoder = EventEncoder()

# Encode an event
encoded_event = encoder.encode(event)
```

### 用法

通常在 HTTP 处理程序中使用 `EventEncoder` 将事件对象转换成数据流。当前实现将事件编码为服务器发送事件（SSE），客户端可通过 EventSource API 接收。

### 方法

#### `__init__(accept: str = None)`

创建编码器实例。

| 参数 | 类型 | 说明 |
| - | - | - |
| `accept` | `str`（可选） | 客户端接受的内容类型 |

#### `encode(event: BaseEvent) -> str`

将事件编码为字符串。

| 参数 | 类型 | 说明 |
| - | - | - |
| `event` | `BaseEvent` | 要编码的事件 |

**返回值**：SSE 格式的事件字符串。

### 示例

```python theme={null}
from ag_ui.core import TextMessageContentEvent, EventType
from ag_ui.encoder import EventEncoder

# Create an event
event = TextMessageContentEvent(
    type=EventType.TEXT_MESSAGE_CONTENT,
    message_id="msg_123",
    delta="Hello, world!"
)

# Initialize the encoder
encoder = EventEncoder()

# Encode the event
encoded_event = encoder.encode(event)
print(encoded_event)
# Output: data: {"type":"TEXT_MESSAGE_CONTENT","messageId":"msg_123","delta":"Hello, world!"}\n\n
```

### 实现细节

编码器在内部将事件转换成 JSON，并按以下结构格式化为服务器发送事件。

```
data: {json-serialized event}\n\n
```

客户端可以通过此格式持续接收事件流，并在事件到达时立即处理。


本文档使用开发者文档平台 [Mintlify](https://mintlify.com) 构建和托管。