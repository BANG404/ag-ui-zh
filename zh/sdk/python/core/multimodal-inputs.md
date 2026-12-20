# 多模态输入

> 在 ag_ui.core 中使用按模态区分的用户输入片段，支持带类型的数据源和 URL 源

# 多模态输入

`UserMessage.content` 接受纯文本或有序的多模态片段列表。

```python theme={null}
from ag_ui.core import (
    UserMessage,
    TextPart,
    ImagePart,
    DocumentPart,
    UrlSource,
)

message = UserMessage(
    id="user-1",
    content=[
        TextPart(text="Summarize this PDF and screenshot"),
        ImagePart(
            source=UrlSource(
                value="https://example.com/screen.png",
                mime_type="image/png",
            )
        ),
        DocumentPart(
            source=UrlSource(
                value="https://example.com/report.pdf",
                mime_type="application/pdf",
            )
        ),
    ],
)
```

## 来源类型

使用 `source.type` 描述数据传递方式。

* `data`：内联 Base64 数据，必填 `mime_type`
* `url`：HTTP(S) 或数据 URL，可选 `mime_type`

## 常见用例

### 视觉问答

```python theme={null}
from ag_ui.core import UserMessage, TextPart, ImagePart, UrlSource

message = UserMessage(
    id="q1",
    content=[
        TextPart(text="What issue do you see in this UI?"),
        ImagePart(
            source=UrlSource(
                value="https://example.com/ui.png",
                mime_type="image/png",
            ),
            metadata={"detail": "high"},
        ),
    ],
)
```

### 音频转写

```python theme={null}
from ag_ui.core import UserMessage, TextPart, AudioPart, UrlSource

message = UserMessage(
    id="q2",
    content=[
        TextPart(text="Transcribe this recording."),
        AudioPart(
            source=UrlSource(
                value="https://example.com/meeting.wav",
                mime_type="audio/wav",
            )
        ),
    ],
)
```

### 已弃用的二进制模型

`BinaryInputContent` 已弃用，并会发出 `DeprecationWarning`。迁移到模态专属片段期间，暂时保留该模型以提供兼容性。


本文档使用开发者文档平台 [Mintlify](https://mintlify.com) 构建和托管。