# 多模态输入

> 在 @ag-ui/core 中使用按模态区分的用户输入片段，支持带类型的数据源和 URL 源

# 多模态输入

`UserMessage.content` 接受纯文本或有序的多模态内容片段数组。

```typescript theme={null}
import { UserMessage } from "@ag-ui/core"

const message: UserMessage = {
  id: "user-1",
  role: "user",
  content: [
    { type: "text", text: "Summarize this PDF and screenshot" },
    {
      type: "image",
      source: {
        type: "url",
        value: "https://example.com/screen.png",
        mimeType: "image/png",
      },
    },
    {
      type: "document",
      source: {
        type: "url",
        value: "https://example.com/report.pdf",
        mimeType: "application/pdf",
      },
    },
  ],
}
```

## 来源类型

使用 `source.type` 描述数据传递方式。

* `data`：内联 Base64 数据，必填 `mimeType`
* `url`：HTTP(S) 或数据 URL，可选 `mimeType`

## 常见用例

### 视觉问答

```typescript theme={null}
{
  id: "q1",
  role: "user",
  content: [
    { type: "text", text: "What issue do you see in this UI?" },
    {
      type: "image",
      source: { type: "url", value: "https://example.com/ui.png", mimeType: "image/png" },
      metadata: { detail: "high" },
    },
  ],
}
```

### 音频转写

```typescript theme={null}
{
  id: "q2",
  role: "user",
  content: [
    { type: "text", text: "Transcribe this recording." },
    {
      type: "audio",
      source: { type: "url", value: "https://example.com/meeting.wav", mimeType: "audio/wav" },
    },
  ],
}
```

### 混合媒体比较

```typescript theme={null}
{
  id: "q3",
  role: "user",
  content: [
    { type: "text", text: "Compare the screenshot with the spec." },
    {
      type: "image",
      source: { type: "data", value: "iVBORw0KGgo...", mimeType: "image/png" },
    },
    {
      type: "document",
      source: { type: "url", value: "https://example.com/spec.pdf", mimeType: "application/pdf" },
    },
  ],
}
```


本文档使用开发者文档平台 [Mintlify](https://mintlify.com) 构建和托管。