# 多模态输入

> 在 AGUI.Abstractions 中使用按模态区分的用户输入片段，支持带类型的数据源和 URL 源

# 多模态输入

`AGUIUserMessage.Content` 通过联合类型 `AGUIContent` 接受纯文本或多模态内容片段的有序数组。

```csharp theme={null}
using System.Text.Json;
using AGUI.Abstractions;

var message = new AGUIUserMessage
{
    Id = "user-1",
    Content =
    [
        new AGUITextInputContent
        {
            Text = "Summarize this PDF and screenshot"
        },
        new AGUIImageInputContent
        {
            Source = new AGUIInputContentUrlSource
            {
                Value = "https://example.com/screen.png",
                MimeType = "image/png"
            }
        },
        new AGUIDocumentInputContent
        {
            Source = new AGUIInputContentUrlSource
            {
                Value = "https://example.com/report.pdf",
                MimeType = "application/pdf"
            }
        }
    ]
};
```

## 用户消息内容

AG-UI 传输用户消息时采用 `content: string | InputContent[]`，在 .NET 中由 `AGUIContent` 表示。

```csharp theme={null}
var plainText = new AGUIUserMessage
{
    Id = "user-1",
    Content = "Hello"
};

var parts = new AGUIUserMessage
{
    Id = "user-2",
    Content =
    [
        new AGUITextInputContent { Text = "Describe this image." },
        new AGUIImageInputContent
        {
            Source = new AGUIInputContentUrlSource
            {
                Value = "https://example.com/image.png",
                MimeType = "image/png"
            }
        }
    ]
};
```

`AGUIContent` 支持从 `string`、`List<AGUIInputContent>` 和 `AGUIInputContent[]` 隐式转换，支持集合表达式，并实现 `IReadOnlyList<AGUIInputContent>` 以统一读取方式。存储值为字符串时，只读列表接口将它呈现为单个 `AGUITextInputContent`。

## 输入内容类型

所有内容片段都继承自 `AGUIInputContent`，使用 JSON 的 `type` 判别字段。

| C# 类型 | JSON `type` | 属性 |
| - | - | - |
| `AGUITextInputContent` | `text` | `text` |
| `AGUIImageInputContent` | `image` | `source`，可选 `metadata` |
| `AGUIAudioInputContent` | `audio` | `source`，可选 `metadata` |
| `AGUIVideoInputContent` | `video` | `source`，可选 `metadata` |
| `AGUIDocumentInputContent` | `document` | `source`，可选 `metadata` |
| `AGUIBinaryInputContent` | `binary` | `mimeType`，可选 `id`、`url`、`data`、`filename` |

### 文本

```csharp theme={null}
var text = new AGUITextInputContent
{
    Text = "What issue do you see in this UI?"
};
```

| C# 属性 | JSON 字段 | 类型 | 说明 |
| - | - | - | - |
| `Type` | `type` | `"text"` | 内容判别值 |
| `Id` | `id` | `string?` | 可选的片段标识符 |
| `Text` | `text` | `string` | 文本内容 |
| `Metadata` | `metadata` | `JsonElement?` | 可选的元数据，例如搜索结果的来源和标题 |

### 媒体片段

图像、音频、视频和文档都继承自 `AGUIMediaInputContent`。

```csharp theme={null}
var image = new AGUIImageInputContent
{
    Source = new AGUIInputContentUrlSource
    {
        Value = "https://example.com/ui.png",
        MimeType = "image/png"
    },
    Metadata = JsonDocument.Parse("""{"detail":"high"}""").RootElement.Clone()
};
```

| C# 属性 | JSON 字段 | 类型 | 说明 |
| - | - | - | - |
| `Type` | `type` | `"image"`、`"audio"`、`"video"` 或 `"document"` | 内容判别值 |
| `Id` | `id` | `string?` | 可选的片段标识符 |
| `Source` | `source` | `AGUIInputContentSource` | 数据、URL 或提供商文件源 |
| `Metadata` | `metadata` | `JsonElement?` | 可选的模态专属元数据 |

服务器将 AG-UI 请求适配到 Microsoft.Extensions.AI 时，`AGUIChatMessageExtensions.AsChatMessages()` 将数据源映射为 `DataContent`，URL 源映射为 `UriContent`，文件源映射为 `HostedFileContent`（句柄变为 `FileId`。`Provider` 在此没有对应字段，因此该次转换会丢弃它，但经 JSON 和 protobuf 往返转换时可保留）。转换保留源 MIME 类型。URL 源省略 `mimeType` 时，`UriContent` 从 URL 推断。若 URL 扩展名无法识别，则根据标准判别值填入 `image/*`、`audio/*` 或 `video/*`，以保留模态。

MEAI 内容的 `AdditionalProperties["metadata"]` 键保存完整的 `metadata` 值，包括对象形式的值。对于内联数据，还会将字符串属性 `metadata.filename` 赋给 `DataContent.Name`，让支持文件的提供商收到文件名。

客户端方向上，`AsAGUIMessages(jsonSerializerOptions)` 按 MIME 类型将 `DataContent` 和 `UriContent` 映射为标准媒体片段，并将其 `AdditionalProperties` 序列化为片段的 `metadata`。若尚无 `metadata.filename` 属性，还会将 `DataContent.Name` 写入该属性。

### 二进制

`AGUIBinaryInputContent` 表示任意二进制输入片段。

```csharp theme={null}
var binary = new AGUIBinaryInputContent
{
    MimeType = "application/octet-stream",
    Data = "AAECAwQ=",
    Filename = "payload.bin"
};
```

| C# 属性 | JSON 字段 | 类型 | 说明 |
| - | - | - | - |
| `Type` | `type` | `"binary"` | 内容判别值 |
| `MimeType` | `mimeType` | `string` | MIME 类型 |
| `Id` | `id` | `string?` | 可选的二进制标识符 |
| `Url` | `url` | `string?` | 可选的二进制数据 URL |
| `Data` | `data` | `string?` | 可选的内联 Base64 数据 |
| `Filename` | `filename` | `string?` | 可选的文件名 |

## 来源类型

媒体输入片段使用 `AGUIInputContentSource`，该类型层次结构由 JSON 字段 `type` 区分。

### 数据源

内联 Base64 数据使用 `AGUIInputContentDataSource`。`mimeType` 为必填项。

```csharp theme={null}
var source = new AGUIInputContentDataSource
{
    Value = "iVBORw0KGgo...",
    MimeType = "image/png"
};
```

| C# 属性 | JSON 字段 | 类型 | 说明 |
| - | - | - | - |
| `Type` | `type` | `"data"` | 来源判别值 |
| `Value` | `value` | `string` | 内联 Base64 数据 |
| `MimeType` | `mimeType` | `string` | 数据的 MIME 类型 |

### URL 源

HTTP(S) URL 或数据 URL 使用 `AGUIInputContentUrlSource`。`mimeType` 可选。

```csharp theme={null}
var source = new AGUIInputContentUrlSource
{
    Value = "https://example.com/meeting.wav",
    MimeType = "audio/wav"
};
```

| C# 属性 | JSON 字段 | 类型 | 说明 |
| - | - | - | - |
| `Type` | `type` | `"url"` | 来源判别值 |
| `Value` | `value` | `string` | URL 或数据 URL |
| `MimeType` | `mimeType` | `string?` | 可选的 MIME 类型 |

### 文件源

字节已存放在模型提供商处时使用 `AGUIInputContentFileSource`，例如 OpenAI 或 Anthropic 文件 ID、Gemini 文件 URI。系统不会拉取数据，`Value` 是不透明值，只应交回签发它的提供商，否则应丢弃该片段。`provider` 和 `mimeType` 可选。

```csharp theme={null}
var source = new AGUIInputContentFileSource
{
    Value = "file-abc123",
    Provider = "openai",
    MimeType = "application/pdf"
};
```

| C# 属性 | JSON 字段 | 类型 | 说明 |
| - | - | - | - |
| `Type` | `type` | `"file"` | 来源判别值 |
| `Value` | `value` | `string` | 提供商签发的原始句柄 |
| `Provider` | `provider` | `string?` | 签发者，例如 `"openai"`、`"anthropic"`、`"google"` |
| `MimeType` | `mimeType` | `string?` | 可选的 MIME 类型 |

## 常见用例

### 视觉问答

```csharp theme={null}
var message = new AGUIUserMessage
{
    Id = "q1",
    Content =
    [
        new AGUITextInputContent
        {
            Text = "What issue do you see in this UI?"
        },
        new AGUIImageInputContent
        {
            Source = new AGUIInputContentUrlSource
            {
                Value = "https://example.com/ui.png",
                MimeType = "image/png"
            },
            Metadata = JsonDocument.Parse("""{"detail":"high"}""").RootElement.Clone()
        }
    ]
};
```

### 音频转写

```csharp theme={null}
var message = new AGUIUserMessage
{
    Id = "q2",
    Content =
    [
        new AGUITextInputContent
        {
            Text = "Transcribe this recording."
        },
        new AGUIAudioInputContent
        {
            Source = new AGUIInputContentUrlSource
            {
                Value = "https://example.com/meeting.wav",
                MimeType = "audio/wav"
            }
        }
    ]
};
```

### 混合媒体比较

```csharp theme={null}
var message = new AGUIUserMessage
{
    Id = "q3",
    Content =
    [
        new AGUITextInputContent
        {
            Text = "Compare the screenshot with the spec."
        },
        new AGUIImageInputContent
        {
            Source = new AGUIInputContentDataSource
            {
                Value = "iVBORw0KGgo...",
                MimeType = "image/png"
            }
        },
        new AGUIDocumentInputContent
        {
            Source = new AGUIInputContentUrlSource
            {
                Value = "https://example.com/spec.pdf",
                MimeType = "application/pdf"
            }
        }
    ]
};
```

> [!TIP]
>
> 简单的纯文本轮次可以直接给 `Content` 传入字符串。若需要保留顺序，
> 或用户消息同时包含文本和媒体，请使用多模态片段。


本文档使用开发者文档平台 [Mintlify](https://mintlify.com) 构建和托管。