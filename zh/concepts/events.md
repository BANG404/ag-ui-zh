# 事件

> 了解智能体与用户交互协议中的事件

# 事件

智能体与用户交互协议采用基于事件的流式架构。事件是智能体与前端之间通信的基本单位，支持实时、结构化的交互。

## 事件类型概览

协议按用途将事件划分为以下类别。

| 类别 | 说明 |
| - | - |
| 生命周期事件 | 监控智能体运行进度 |
| 文本消息事件 | 处理流式文本内容 |
| 工具调用事件 | 管理智能体执行工具的过程 |
| 状态管理事件 | 同步智能体与界面之间的状态 |
| 活动事件 | 展示正在进行的活动进度 |
| 子智能体事件 | 跟踪子智能体并标明输出来源 |
| 特殊事件 | 支持自定义功能 |
| 草案事件 | 尚在开发中的事件提案 |

## 事件基础属性

所有事件都具备以下基础属性。

| 属性 | 说明 |
| - | - |
| `type` | 具体事件类型的标识符 |
| `timestamp` | 可选时间戳，指示事件的创建时间 |
| `rawEvent` | 可选字段，在事件经过转换时保存原始事件数据 |
| `metadata` | 附加在事件上的可选信息 |

### 元数据

`metadata` 是一个允许自定义键的可选对象，可以为事件附加令牌用量、追踪 ID、结束原因等信息。它在基础事件上统一声明，因此所有事件类型都具备此字段。

消费方将事件的元数据逐键合并进该事件构建的消息，后写入的值优先。这样，生产方可以在消息的最后一个事件中发送令牌用量，无需提前知道用量。

完整规则见[元数据](https://docs.ag-ui.com/concepts/metadata.md)，涵盖保留键 `ag-ui`、参与和不参与合并的事件、工具调用如何携带各自的元数据，以及该对象在不同传输方式下的行为。

大多数事件还接受可选的 `subagentRunId`，标识生成事件的子智能体。缺少该字段的事件属于父智能体。详见[子智能体](https://docs.ag-ui.com/concepts/subagents.md)。

## 生命周期事件

这类事件描述智能体一次运行的生命周期。典型运行以 `RunStarted` 事件开始，中间可以出现多对 `StepStarted` 和 `StepFinished`，最终以 `RunFinished`（成功）或 `RunError`（失败）结束。

生命周期事件为运行提供清晰结构，让前端能够跟踪进度、管理界面状态并妥善处理错误。它们统一了操作起止的判定方式，便于实现加载指示、进度跟踪和错误恢复等功能。

```mermaid theme={null}
sequenceDiagram
    participant Agent
    participant Client

    Note over Agent,Client: Run begins
    Agent->>Client: RunStarted

    opt Sending steps is optional
        Note over Agent,Client: Step execution
        Agent->>Client: StepStarted
        Agent->>Client: StepFinished
    end

    Note over Agent,Client: Run completes
    alt
        Agent->>Client: RunFinished
    else
        Agent->>Client: RunError
    end
```

每次运行必须以 `RunStarted` 开始，以 `RunFinished` 或 `RunError` 结束。步骤事件可选，单次运行中可以多次出现，方便分阶段观察进度。

### RunStarted

表示智能体开始一次运行。

智能体开始处理请求时首先发送 `RunStarted` 事件，用唯一的 `runId` 标识新的执行上下文。前端可以据此初始化进度指示器或加载状态等界面元素，并利用事件提供的标识符将后续事件关联到本次运行。

| 属性 | 说明 |
| - | - |
| `threadId` | 对话线程 ID |
| `runId` | 智能体运行 ID |
| `parentRunId` | 可选的谱系指针，用于分支或时间回溯。若存在，指向同一线程中此前的一次运行，构成类似 Git 的只追加日志 |
| `input` | 可选，本次实际发送给智能体的输入载荷。可以省略历史记录中已有的消息，compactEvents() 会进行规范化处理 |

### RunFinished

表示一次智能体运行结束。每次运行都以 `RunFinished` 或 `RunError` 终止。

`RunFinished` 有一个可选的可辨识联合类型字段 `outcome`。

* **省略**表示旧版生产方尚未采用支持中断的生命周期，按正常完成处理。
* `outcome: { type: "success" }` 表示运行正常完成。为向后兼容，可选字段 `result` 仍在事件根级别。
* `outcome: { type: "interrupt", interrupts: [...] }` 表示运行暂停并等待人工输入。非空数组 `interrupts` 位于该结果变体内。客户端通过发起新运行恢复执行，其 `RunAgentInput` 包含 `resume` 数组，逐一回应所有待处理中断。

> [!NOTE]
>
> 有关完整的中断生命周期，包括 `Interrupt` 类型、契约规则、错误
> 处理、原因分类以及实例，请参阅
> [中断](https://docs.ag-ui.com/concepts/interrupts.md)。

### RunError

表示智能体运行期间出错。

`RunError` 事件表示智能体遇到无法恢复的错误，导致运行提前终止。前端可以根据错误详情显示合适的错误消息，并在可行时提供恢复选项。`RunError` 事件之后，本次运行不再执行任何处理。

| 属性 | 说明 |
| - | - |
| `message` | 错误消息 |
| `code` | 可选错误代码 |

### StepStarted

表示智能体运行中的一个步骤开始。

`StepStarted` 事件表示智能体开始处理特定子任务或进入某一阶段。步骤使前端能够更细致地跟踪进度、提供反馈。步骤虽可选，但对于适合拆分为多个可观察阶段的复杂操作，强烈建议使用。`stepName` 可填写当前正在执行的节点或函数名称。

| 属性 | 说明 |
| - | - |
| `stepName` | 步骤名称 |

### StepFinished

表示智能体运行中的一个步骤已完成。

`StepFinished` 事件表示智能体已完成某个子任务或阶段。它与对应的 `StepStarted` 事件一起界定一个独立的工作单元。前端可以据此更新进度、播放完成动画或显示该步骤的结果。`stepName` 必须与对应 `StepStarted` 事件中的值一致，才能正确配对步骤的开始和结束。

| 属性 | 说明 |
| - | - |
| `stepName` | 步骤名称 |

## 文本消息事件

这类事件描述对话中文本消息的生命周期。消息以流式方式增量传输。先发送 `TextMessageStart` 事件，再通过一个或多个 `TextMessageContent` 事件陆续发送就绪的文本片段，最后以 `TextMessageEnd` 事件结束。

流式传输允许在生成消息时实时展示内容，用户无需等待整条消息生成完毕，界面响应更快。

```mermaid theme={null}
sequenceDiagram
    participant Agent
    participant Client

    Note over Agent,Client: Message begins
    Agent->>Client: TextMessageStart

    loop Content streaming
        Agent->>Client: TextMessageContent
    end

    Note over Agent,Client: Message completes
    Agent->>Client: TextMessageEnd
```

每个 `TextMessageContent` 事件的 `delta` 字段包含一个文本片段。前端应按接收顺序拼接这些增量，构建完整消息。`messageId` 属性将相关事件联系起来，便于前端将片段归入正确的消息。

### TextMessageStart

表示一条文本消息开始。

`TextMessageStart` 事件在对话中初始化新文本消息，建立唯一的 `messageId`，供后续内容片段和结束事件引用。前端可以提前准备界面，例如创建带加载指示器的消息气泡。`role` 属性标明消息来自助手还是其他对话参与者。

| 属性 | 说明 |
| - | - |
| `messageId` | 消息的唯一标识符 |
| `role` | 消息发送者的角色（"developer"、"system"、"assistant"、"user"、"tool"） |

### TextMessageContent

表示流式文本消息中的一个内容片段。

`TextMessageContent` 事件逐步传送已生成的消息文本。每个事件的 `delta` 属性包含一小段文本，应追加到之前接收的片段之后。流式事件让界面能实时显示内容，提升交互体验。实现时应高效处理这些事件，确保文本渲染流畅，避免明显延迟或闪烁。

| 属性 | 说明 |
| - | - |
| `messageId` | 与 `TextMessageStart` 中的 ID 一致 |
| `delta` | 非空文本片段 |

### TextMessageEnd

表示一条文本消息结束。

`TextMessageEnd` 事件标记流式文本消息已完成。前端收到它后即可确认不会再有新内容，完成渲染、移除加载指示器，并按需触发后续操作，例如启用回复控件或自动滚动以展示整条消息。

| 属性 | 说明 |
| - | - |
| `messageId` | 与 `TextMessageStart` 中的 ID 一致 |

### TextMessageChunk

可自动展开为 Start → Content → End 的便捷事件。

使用 `TextMessageChunk` 事件即可省略显式的 `TextMessageStart` 和 `TextMessageEnd` 事件。客户端流转换器会将片段展开为标准的三段式事件序列。

* 消息首个片段必须包含 `messageId`，并触发 `TextMessageStart`（未提供角色时默认为 `assistant`）。
* 每个带 `delta` 的片段都会为当前 `messageId` 触发一个 `TextMessageContent` 事件。
* 当流切换到新消息 ID 或传输完毕时，会自动发送 `TextMessageEnd`。

| 属性 | 说明 |
| - | - |
| `messageId` | 可选的消息唯一标识符，消息首个片段必填 |
| `role` | 可选的发送者角色（"developer"、"system"、"assistant"、"user"） |
| `delta` | 可选的消息文本内容 |

## 工具调用事件

这类事件描述智能体调用工具的生命周期。工具调用与文本消息一样采用流式传输。智能体需要工具时，先发送 `ToolCallStart` 事件，再通过一个或多个 `ToolCallArgs` 事件流式传送参数，最后以 `ToolCallEnd` 事件结束。

这样前端就能实时展示工具执行情况，让用户立即看到智能体正在调用哪些工具以及使用哪些参数。

```mermaid theme={null}
sequenceDiagram
    participant Agent
    participant Client

    Note over Agent,Client: Tool call begins
    Agent->>Client: ToolCallStart

    loop Arguments streaming
        Agent->>Client: ToolCallArgs
    end

    Note over Agent,Client: Tool call completes
    Agent->>Client: ToolCallEnd

    Note over Agent,Client: Tool execution result
    Agent->>Client: ToolCallResult
```

每个 `ToolCallArgs` 事件的 `delta` 字段包含一段参数。前端应按接收顺序拼接增量，构造完整的参数对象。`toolCallId` 属性关联所有相关事件，使前端能够将参数片段归入正确的工具调用。

### ToolCallStart

表示一次工具调用开始。

`ToolCallStart` 事件表示智能体正在调用工具以执行特定功能。事件提供工具名称，并建立唯一的 `toolCallId`，供本次调用的后续事件引用。前端可以据此展示工具使用情况，例如通知用户某项操作正在进行。可选的 `parentMessageId` 将调用关联到对话中的特定消息，为调用原因提供上下文。

| 属性 | 说明 |
| - | - |
| `toolCallId` | 工具调用的唯一标识符 |
| `toolCallName` | 被调用的工具名称 |
| `parentMessageId` | 可选的父消息 ID |

### ToolCallArgs

表示工具调用的一段参数数据。

`ToolCallArgs` 事件增量发送已生成的参数。每个事件的 `delta` 属性包含一段参数数据，通常是 JSON 片段，拼接后形成完整的参数对象。复杂调用可能需要较长时间构造参数，此时流式传输尤其有用。前端可逐步向用户展示工具收到的具体参数。

| 属性 | 说明 |
| - | - |
| `toolCallId` | 与 `ToolCallStart` 中的 ID 一致 |
| `delta` | 参数数据片段 |

### ToolCallEnd

表示一次工具调用结束。

`ToolCallEnd` 事件标记工具调用描述已完成。此时所有参数都已传输，工具正在执行或已执行完毕。前端可完成调用信息的展示并准备接收结果。在单独返回执行结果的系统中，该事件表示智能体已经指定工具及其参数，正在等待或已收到结果。

| 属性 | 说明 |
| - | - |
| `toolCallId` | 与 `ToolCallStart` 中的 ID 一致 |

### ToolCallResult

提供工具调用的执行结果。

`ToolCallResult` 事件在系统执行完智能体先前调用的工具后发送，携带工具的实际输出。工具调用描述分为开始、参数和结束三阶段流式传输，而工具通常一次生成完整输出，因此结果整体发送。前端可以展示结果、将其追加到对话历史，或根据输出触发后续操作。

| 属性 | 说明 |
| - | - |
| `messageId` | 结果所属的对话消息 ID |
| `toolCallId` | 与对应 `ToolCallStart` 事件中的 ID 一致 |
| `content` | 工具执行的实际结果或输出内容 |
| `role` | 可选角色标识符，工具结果通常为 "tool" |

### ToolCallChunk

可自动展开为 Start → Args → End 的便捷事件。

使用 `ToolCallChunk` 事件即可省略显式的 `ToolCallStart` 和 `ToolCallEnd` 事件。客户端流转换器将片段展开为标准的三段式工具调用事件序列。

* 工具调用的首个片段必须包含 `toolCallId` 和 `toolCallName`，并触发 `ToolCallStart`（同时传递已有的 `parentMessageId`）。
* 每个带 `delta` 的片段都会为当前 `toolCallId` 触发一个 `ToolCallArgs` 事件。
* 当流切换到新的 `toolCallId` 或传输完毕时，会自动发送 `ToolCallEnd`。

| 属性 | 说明 |
| - | - |
| `toolCallId` | 工具调用首个片段必填，后续片段可选 |
| `toolCallName` | 工具调用首个片段必填，后续片段可选 |
| `parentMessageId` | 可选的父消息 ID |
| `delta` | 可选参数数据片段，通常为 JSON 片段 |

## 状态管理事件

这类事件管理智能体状态并将其与前端同步。协议采用高效的快照与增量模式，在开始时或偶尔发送完整状态快照，持续变化则通过增量更新传送。

这种方式兼顾完整性和效率。快照为前端提供完整的状态上下文，增量则减少频繁更新的数据传输量。两者配合，前端无需接收冗余数据即可准确掌握智能体状态。

```mermaid theme={null}
sequenceDiagram
    participant Agent
    participant Client

    Note over Agent,Client: Initial state transfer
    Agent->>Client: StateSnapshot

    Note over Agent,Client: Incremental updates
    loop State changes over time
        Agent->>Client: StateDelta
        Agent->>Client: StateDelta
    end

    Note over Agent,Client: Occasional full refresh
    Agent->>Client: StateSnapshot

    loop More incremental updates
        Agent->>Client: StateDelta
    end

    Note over Agent,Client: Message history update
    Agent->>Client: MessagesSnapshot
```

结合快照与增量，前端可以高效跟踪智能体状态变化并保持一致。快照充当同步点，将状态重置到已知基线，两次快照之间则通过增量轻量更新。

### StateSnapshot

提供智能体状态的完整快照。

`StateSnapshot` 事件提供智能体当前状态的完整表示，通常在交互开始或需要同步时发送。它包含前端所需的所有状态变量，足以重建内部表示。前端应使用快照内容整体替换现有状态模型，避免与先前状态合并。

| 属性 | 说明 |
| - | - |
| `snapshot` | 完整状态快照 |

### StateDelta

使用 JSON Patch 局部更新智能体状态。

`StateDelta` 事件以 JSON Patch 操作（RFC 6902）的形式提供状态增量。每个增量描述对当前状态模型的具体修改。仅发送变更可以节省带宽。前端应依次应用补丁以确保状态准确。若应用补丁后发现不一致，可以请求新的 `StateSnapshot`。

| 属性 | 说明 |
| - | - |
| `delta` | JSON Patch 操作数组（RFC 6902） |

### MessagesSnapshot

提供对话中所有消息的快照。

`MessagesSnapshot` 事件专门提供当前对话的完整消息历史，区别于通用状态快照。它适用于初始化聊天历史、连接中断后重新同步，或用户中途加入对话时展示完整记录。前端应借此建立或刷新用户看到的对话上下文。

| 属性 | 说明 |
| - | - |
| `messages` | 消息对象数组 |

`MessagesSnapshot` 中的 `activity` 和 `reasoning` 消息按角色整体处理。快照只要包含某角色的任何消息，就代表该角色的完整消息集。重复的条目替换客户端副本，遗漏的条目则删除。若完全没有该角色的消息，快照便不涉及此角色，客户端保留已有消息。

这两类角色默认由客户端维护，可以安全省略。活动消息会从 `RunAgentInput` 中剔除，永远不会回传给智能体。推理通常也只存在于流式 `Reasoning` 事件中。不跟踪这两类消息的后端直接从快照中省略它们即可，客户端已有内容不会丢失。

## 活动事件

活动事件以结构化形式呈现聊天消息之间正在进行的活动。它们沿用状态系统的快照与增量模式，方便界面立即渲染完整活动视图，并在收到新信息时增量更新。

活动消息与其他所有消息共用 ID 空间。其 `messageId` 不能由文本或推理消息复用，反之亦然。不同消息的 `content` 结构不同，活动使用结构化对象，文本和推理使用字符串，共用 ID 会导致歧义。若收到的文本或推理消息使用了已有活动消息的 ID，客户端应保持原活动消息不变。

### ActivitySnapshot

提供活动消息的完整快照。

| 属性 | 说明 |
| - | - |
| `messageId` | 此事件更新的 `ActivityMessage` 的标识符 |
| `activityType` | 活动类型判别字段，例如 `"PLAN"`、`"SEARCH"` |
| `content` | 表示完整活动状态的结构化 JSON 载荷 |
| `replace` | 可选，默认为 `true`。值为 `false` 且消息已存在时忽略快照 |

前端应使用快照的载荷新建 `ActivityMessage` 或替换现有消息。

### ActivityDelta

通过 JSON Patch 操作增量更新现有活动。

| 属性 | 说明 |
| - | - |
| `messageId` | 目标活动消息的标识符 |
| `activityType` | 活动类型判别字段，与最近快照的值一致 |
| `patch` | 要对活动数据执行的 RFC 6902 JSON Patch 操作数组 |

应按顺序将活动增量应用到此前同步的活动内容上。如果发现数据不一致，应用可请求或发送新的 `ActivitySnapshot` 重新同步。

## 特殊事件

特殊事件支持系统专属功能和外部系统集成，增强协议的灵活性。这些事件服务于专门用途，无需遵循其他事件的标准生命周期或流式传输模式。

### Raw

用于透传外部系统的事件。

`Raw` 事件封装来自不原生支持 AG-UI 协议的外部系统或来源的事件。借助标准化封装，协议能与其他基于事件的系统互操作。`event` 属性保留原始事件数据，可选的 `source` 属性标明来源系统。前端可据此直接处理外部事件，或交给相应系统的专用处理器。

| 属性 | 说明 |
| - | - |
| `event` | 原始事件数据 |
| `source` | 可选的来源标识符 |

### Custom

用于应用特有的自定义事件。

`Custom` 事件为标准事件未覆盖的功能提供扩展机制。`Raw` 事件用于透传，`Custom` 事件则是协议明确规定、语义由应用定义的事件。`name` 属性标识具体的自定义事件类型，`value` 属性包含相关数据。这样无需修改正式规范即可扩展协议。团队应记录自定义事件的定义，以确保前端和智能体实现一致。

| 属性 | 说明 |
| - | - |
| `name` | 自定义事件名称 |
| `value` | 与事件关联的值 |

## 推理事件

推理事件让大语言模型的推理过程可见且连贯，同时保护思维链隐私。智能体可以展示摘要等推理信号，通过加密推理项跨轮次延续状态，无需暴露原始思维链。这对 `store:false` 或零数据保留策略尤为重要。

本设计借鉴了加密推理项的概念，详见 [OpenAI ZTR 文档](https://developers.openai.com/cookbook/examples/responses_api/reasoning_items/#encrypted-reasoning-items)、[OpenAI store 参数文档](https://platform.openai.com/docs/api-reference/responses/create#responses_create-store) 和 [Gemini 思考签名](https://ai.google.dev/gemini-api/docs/thought-signatures)。

有关隐私、合规指南和实现示例等完整说明，请参阅[推理](https://docs.ag-ui.com/concepts/reasoning.md)。

```mermaid theme={null}
sequenceDiagram
    participant Agent
    participant Client

    Note over Agent,Client: Reasoning begins
    Agent->>Client: ReasoningStart

    Note over Agent,Client: Stream reasoning content
    Agent->>Client: ReasoningMessageStart
    Agent->>Client: ReasoningMessageContent
    Agent->>Client: ReasoningMessageEnd

    Note over Agent,Client: Reasoning completes
    Agent->>Client: ReasoningEnd
```

### ReasoningStart

标记推理开始。

`ReasoningStart` 事件表示智能体开始推理，通过唯一的 `messageId` 建立推理上下文。

| 属性 | 说明 |
| - | - |
| `messageId` | 本次推理的唯一标识符 |

### ReasoningMessageStart

表示一条推理消息开始。

`ReasoningMessageStart` 事件开启一条流式推理消息，包含应向用户展示的可见部分，例如摘要或局部思维链。

| 属性 | 说明 |
| - | - |
| `messageId` | 消息的唯一标识符 |
| `role` | 推理消息的角色（`"reasoning"`） |

### ReasoningMessageContent

表示流式推理消息中的一个内容片段。

`ReasoningMessageContent` 事件向客户端增量传送推理内容。应拼接所有具有相同 `messageId` 的内容事件，形成完整的可见推理内容。

| 属性 | 说明 |
| - | - |
| `messageId` | 与 ReasoningMessageStart 中的 ID 一致 |
| `delta` | 推理内容片段（非空字符串） |

### ReasoningMessageEnd

表示一条推理消息结束。

`ReasoningMessageEnd` 事件表示指定推理消息的所有内容均已发送。客户端应完成相关界面的渲染。

| 属性 | 说明 |
| - | - |
| `messageId` | 与 ReasoningMessageStart 中的 ID 一致 |

### ReasoningMessageChunk

自动开始或结束推理消息的便捷事件。

`ReasoningMessageChunk` 事件自动管理消息生命周期，简化实现。首个带有 `messageId` 的片段隐式开启消息，空的 `delta` 或下一个非推理事件隐式关闭消息。

| 属性 | 说明 |
| - | - |
| `messageId` | 消息 ID，首个事件中不能为空 |
| `delta` | 推理内容片段，空字符串表示消息结束 |

### ReasoningEnd

标记推理结束。

`ReasoningEnd` 事件表示智能体已完成指定上下文中的推理。此后不应再收到具有相同 `messageId` 的推理事件。

| 属性 | 说明 |
| - | - |
| `messageId` | 本次推理的唯一标识符 |

### ReasoningEncryptedValue

将加密的思维链推理内容附加到消息或工具调用上。

`ReasoningEncryptedValue` 事件携带加密推理内容，表示大语言模型与特定实体有关的内部思维链。智能体无需向客户端暴露原始内容，即可跨轮次保留推理状态。客户端只按原样存储并转发密文，只有智能体或获授权的后端才能解密。

| 属性 | 说明 |
| - | - |
| `subtype` | 实体类型为 `"message"` 或 `"tool-call"` |
| `entityId` | 推理所属的消息或工具调用 ID |
| `encryptedValue` | 加密的思维链数据块 |

使用场景

* **消息推理**。将加密推理附加到 `AssistantMessage` 或 `ReasoningMessage` 上，为后续轮次保留上下文
* **工具调用推理**。将加密推理附加到工具调用上，记录智能体选择特定参数的原因或对结果的解读

## 子智能体事件

智能体借助子智能体事件报告已将工作委派给子智能体，方便前端区分各自的输出。没有这些事件时，三个子智能体并发生成的内容会混成一条无法区分的流。

大多数其他事件使用可选的 `subagentRunId` 标明来源。以下三种事件界定子智能体的活动范围，并提供可展示的名称。

`subagentRunId` 标识**一次调用**，与可复用的子智能体定义有别。同一子智能体运行两次会得到两个不同的值。包括嵌套、并发和客户端执行规则在内的完整模型见[子智能体](https://docs.ag-ui.com/concepts/subagents.md)。

```mermaid theme={null}
sequenceDiagram
    participant Agent
    participant Client

    Note over Agent,Client: Subagent begins
    Agent->>Client: SubagentStarted

    Note over Agent,Client: Attributed output
    Agent->>Client: TextMessageStart / Content / End

    Note over Agent,Client: Subagent concludes
    alt Success
        Agent->>Client: SubagentFinished
    else Failure
        Agent->>Client: SubagentError
    end
```

### SubagentStarted

声明一次新的子智能体调用。

| 属性 | 说明 |
| - | - |
| `subagentRunId` | 本次调用的不透明标识符 |
| `name` | 子智能体声明的名称或类型，用于展示 |
| `description` | 可选的易读说明 |
| `parentSubagentRunId` | 嵌套时可指定外层子智能体 |
| `parentToolCallId` | 可选，创建该子智能体的工具调用 |
| `parentMessageId` | 可选，包含该工具调用的消息 |

### SubagentFinished

标记子智能体调用完成。

| 属性 | 说明 |
| - | - |
| `subagentRunId` | 与 SubagentStarted 中的 ID 一致 |
| `result` | 可选完成载荷，与 `RunFinished.result` 对应 |
| `outcome` | 可选的可辨识联合类型，取 `{ type: "success" }` 或 `{ type: "suspended", interruptIds?: string[] }`。省略表示成功，沿用旧版语义。`suspended` 表示子智能体已在执行途中保存检查点并等待外部输入。运行随后以中断结束，`interruptIds` 列出恢复该子智能体所需响应的运行级中断。 |

### SubagentError

标记子智能体调用失败。

| 属性 | 说明 |
| - | - |
| `subagentRunId` | 与 SubagentStarted 中的 ID 一致 |
| `message` | 易读的错误消息 |
| `code` | 可选错误代码 |

> [!NOTE]
>
> `StateSnapshot` 和 `StateDelta` 可以标明来源，但这种标记
> **只记录来源，不表示所有权**，即记录更新由哪个子智能体生成。
> 状态的作用域仍是整次运行。无论是否标明来源，快照和增量
> 都应用到本次运行唯一的状态文档上。
> 各子智能体没有独立状态。

## 已弃用事件

> [!WARNING]
>
> 以下事件已弃用，将在 1.0.0 版本中移除。
> 请改用对应的推理事件。

### 思考事件（已弃用）

`THINKING_*` 事件已由 `REASONING_*` 事件取代。

| 已弃用事件 | 替代事件 |
| - | - |
| `THINKING_START` | `REASONING_START` |
| `THINKING_END` | `REASONING_END` |
| `THINKING_TEXT_MESSAGE_START` | `REASONING_MESSAGE_START` |
| `THINKING_TEXT_MESSAGE_CONTENT` | `REASONING_MESSAGE_CONTENT` |
| `THINKING_TEXT_MESSAGE_END` | `REASONING_MESSAGE_END` |

详细迁移指南见[推理迁移](https://docs.ag-ui.com/concepts/reasoning.md#migration-from-thinking-events)。

## 草案事件

以下事件仍处于草案阶段，定稿前可能发生变化。这些协议扩展提案正处于积极开发和讨论中。

### 元事件

草案

[查看提案](https://docs.ag-ui.com/drafts/meta-events.md)

元事件提供独立于智能体运行的注释和信号，例如用户反馈或外部系统事件。

#### MetaEvent

可在流中任意位置出现的旁路注释事件。

| 属性 | 说明 |
| - | - |
| `metaType` | 应用定义的类型，例如 "thumbs\_up"、"tag" |
| `payload` | 应用定义的载荷 |

### 修改后的生命周期事件

草案

[查看规范](https://docs.ag-ui.com/concepts/interrupts.md)

扩展现有生命周期事件以支持中断和分支。

#### RunFinished（扩展）

`RunFinished` 事件新增字段，以支持能处理中断的工作流。

| 属性 | 说明 |
| - | - |
| `outcome` | 可选的可辨识联合类型，取 `{ type: "success" }` 或 `{ type: "interrupt", interrupts: [...] }`。旧版生产方会省略此字段。 |
| `result` | 可选，形式自由的完成载荷。为兼容旧版生产方，该字段位于事件根级别，可与任何结果并存。 |

有关谱系和输入记录的说明见[序列化](https://docs.ag-ui.com/concepts/serialization.md)。

#### RunStarted（扩展）

`RunStarted` 事件新增字段，以支持分支和输入跟踪。

| 属性 | 说明 |
| - | - |
| `parentRunId` | 可选，用于分支或时间回溯的父运行 ID |
| `input` | 可选，本次运行的实际智能体输入 |

## 事件流模式

协议中的事件通常遵循以下模式。

1. **开始、内容、结束模式**，用于文本消息、工具调用等流式内容
   * `Start` 事件开启流
   * `Content` 事件传送数据片段
   * `End` 事件表示完成

2. **快照与增量模式**，用于状态同步
   * `Snapshot` 提供完整状态
   * `Delta` 事件提供增量更新

3. **生命周期模式**，用于监控智能体运行
   * `Started` 事件表示开始
   * `Finished` 或 `Error` 事件表示结束

## 实现注意事项

实现事件处理器时需注意以下几点。

* 应按接收顺序处理事件
* 具有相同 ID（如 `messageId`、`toolCallId`）的事件属于同一逻辑流
* 实现应能应对乱序传输
* 自定义事件应遵循既有模式以保持一致


本文档使用开发者文档平台 [Mintlify](https://mintlify.com) 构建并托管。