# 子智能体

> 标明运行中的输出由哪个子智能体生成

# 子智能体

许多智能体框架允许将工作委派给子智能体。例如，主管智能体分派调研任务，在“智能体即工具”的模式中一次工具调用本身就是一个嵌套智能体，或者由规划智能体并行分派子任务。

前端接收到的却只有一条事件流。如果没有额外信息，就无法分辨一条消息来自哪个子智能体。三个并发调研的智能体会在界面上呈现为混杂在一起的大段文字。

AG-UI 对子智能体的支持仅解决这一问题。它为每个事件**标明来源**，并报告子智能体何时启动和停止。子智能体的编排、调度和定义完全由框架负责。

## `subagentRunId` 标识一次调用，不能用来标识定义

这一点最重要，也最容易弄错。

`subagentRunId` 是子智能体**单次调用的不透明句柄**。同一个子智能体运行两次会得到两个不同的值。它既不是可复用子智能体定义的稳定标识符，也不是名称。

与顶层运行对照，更容易看清这一区别。

| 顶层 | 子智能体 |
| - | - |
| `agentId` 表示配置好的可复用智能体 | 子智能体的 `name` 表示可复用的子智能体类型 |
| `runId` 表示一次调用的生命周期 | `subagentRunId` 表示一次嵌套调用的生命周期 |

使用时请遵循以下原则。

* **应当**用 `subagentRunId` 作为临时界面状态的键，例如可折叠分组、加载指示器或进度行。
* **不要**以 `subagentRunId` 为键持久化数据并期望该键在后续运行中仍有意义，也不要假设同一个子智能体的两次调用共享同一个值。需要区分子智能体种类时，请使用 `name`。
* **有一个例外**。以 `outcome: { type: "suspended" }` 结束的子智能体在恢复运行时**可以**复用其 ID。若生产方能将恢复工作与挂起的调用关联起来，就应复用 ID。客户端必须将后续 `SubagentStarted` 视为延续（从等待切换到运行中），绝不能当成重复调用。若无法关联，生产方会创建新 ID，客户端转而根据已响应的中断 ID 解除等待状态，详见[挂起](#suspension)。

> [!NOTE]
>
> 此字段在预发布版本中名为 `subagentId`。改名的原因是
> 旧名称容易让人误以为它表示可复用的定义。若你使用的 `canary` 版本
> 仍采用 `subagentId`，字段值的含义不变，只是名称不同。

## 生命周期事件

三种事件界定子智能体的活动范围。

```mermaid theme={null}
sequenceDiagram
    participant Agent
    participant Client

    Note over Agent,Client: Subagent begins
    Agent->>Client: SubagentStarted

    Note over Agent,Client: Attributed output
    Agent->>Client: TextMessageStart / Content / End
    Agent->>Client: ToolCallStart / Args / End

    Note over Agent,Client: Subagent concludes
    alt Success
        Agent->>Client: SubagentFinished
    else Failure
        Agent->>Client: SubagentError
    end
```

### SubagentStarted

声明新的子智能体调用，并提供可在界面显示的名称。

| 属性 | 说明 |
| - | - |
| `subagentRunId` | 本次调用的不透明 ID，必填 |
| `name` | 子智能体声明的类型或名称，用于显示，必填 |
| `description` | 可选的易读说明 |
| `parentSubagentRunId` | 可选，嵌套时的外层子智能体 |
| `parentToolCallId` | 可选，发起该子智能体的工具调用 |
| `parentMessageId` | 可选，包含该工具调用的消息 |

`parentToolCallId` 和 `parentMessageId` 用于“智能体即工具”模式。客户端无需检查 `rawEvent` 即可将子智能体与发起它的调用关联起来，例如在工具调用卡片中渲染子智能体的输出。

### SubagentFinished

结束该子智能体调用在本次运行中的事件流片段。

| 属性 | 说明 |
| - | - |
| `subagentRunId` | 与 `SubagentStarted` 中的 ID 一致，必填 |
| `result` | 可选完成载荷，与 `RunFinished.result` 对应 |
| `outcome` | 可选的类型化结果，与 `RunFinished.outcome` 对应，取 `{ type: "success" }` 或 `{ type: "suspended", interruptIds?: [...] }`。省略表示成功 |

#### 挂起

子智能体可以在任务中途暂停以等待外部输入，例如自身发起的人工审批。运行随后以中断结束（见[中断](https://docs.ag-ui.com/concepts/interrupts.md)）。由于每个已启动的子智能体都要在 `RunFinished` 前关闭，暂停的子智能体仍会发送 `SubagentFinished`，但会带上 `outcome: { type: "suspended" }`，让界面显示“等待中”而非“已完成”。`interruptIds` 列出该子智能体直接负责的运行级中断，每个对应的 `Interrupt` 也通过 `subagentRunId` 反向引用它。如果祖先因后代触发中断而挂起，该列表可以为空或省略。

挂起是唯一允许 `subagentRunId` 有意跨越多次运行的情况。双方各有职责。

* **客户端必须接受**后续运行中复用挂起调用 ID 的 `SubagentStarted`，并视为原调用的延续。将现有分组从等待切回运行中，切勿重复渲染。
* **能够关联时，生产方应复用 ID**。若能将恢复的工作与挂起调用关联起来，就应沿用原 ID。LangGraph 集成从检查点任务标识派生 ID，暂停后仍然有效，因此会复用 ID。客户端由此可无缝延续原分组。
* **无法关联时，生产方创建新 ID**，这也是有效做法。客户端不会一直停在等待状态。挂起结果中的 `interruptIds` 与客户端自己发送的恢复条目共同标明哪些审批已获回应。即使旧 ID 下没有新的延续事件，也可以据此清除等待标记。

### SubagentError

标记子智能体调用失败。

| 属性 | 说明 |
| - | - |
| `subagentRunId` | 与 `SubagentStarted` 中的 ID 一致，必填 |
| `message` | 易读的错误消息，必填 |
| `code` | 可选错误代码 |

## 来源标记

除生命周期事件外，大多数事件都可携带可选的 `subagentRunId`，标明由谁生成。

缺少 `subagentRunId` 的事件属于父智能体。来源标记是增量扩展，若始终不设置该字段，事件流的行为与引入子智能体之前完全一致。

来源标记也可以独立使用。生产方可以标记事件而不发送 `SubagentStarted` 或 `SubagentFinished`。这样界面就能按生成方分组显示输出，无需报告生命周期。客户端必须接受从未声明过的标识符，见[客户端执行的规则](#rules-clients-enforce)。

**可标明来源的事件**包括文本消息系列、工具调用系列、活动事件、推理系列、步骤事件、状态事件以及 `Raw` 和 `Custom`。

**不可标明来源的事件**包括描述整次运行的 `RunStarted`、`RunFinished`、`RunError`，以及 `MessagesSnapshot`。由于一份快照可混合多个生产方的消息，快照按消息分别标明来源。

### 来源标记只记录出处，不赋予所有权

这一区别对状态事件尤为重要，有必要明确说明。

`StateSnapshot` 和 `StateDelta` 都可以标明来源。标记记录**哪个子智能体生成了更新**，不表示该子智能体拥有独立状态。AG-UI 状态以运行为作用域，每次运行只有一份状态文档，带来源标记的快照或增量仍应用到该文档。标记可用于展示出处，例如“调研员更新了共享草稿”，不会创建单独的作用域。

其他独立事件上的标记也是这个含义。给 `Custom` 事件标明来源并不代表子智能体拥有私有的自定义事件，状态也一样。

> [!WARNING]
>
> 子智能体没有各自独立的状态。即使为快照标明来源，
> 也无法保持父智能体状态不变。和其他快照一样，该快照
> 会替换本次运行的状态。若需要隔离各子智能体的数据，
> 请在运行状态中使用不同的键。

生产方从来没有标明状态来源的义务。有些生产方就不会这样做，例如 LangGraph 集成在子智能体活跃时不发送状态，因为其状态是共享文档，在委派过程中发送的快照只能提供局部视图。这是生产方的合理选择，协议并未强制要求。

### 来源标记传递到消息

带来源标记的事件创建消息时，`subagentRunId` 会传给消息。消息本身记录来源，并在多轮对话和快照之间保留来源，渲染层无需重放事件流即可按子智能体对对话分组。

### 工具结果有独立的来源标记

`ToolCallResult` 的来源与其对应的工具调用分别标记。这是有意为之，因为*执行*工具的一方可能与*请求*调用的子智能体不同。例如，前端执行工具，或主管代子智能体执行调用时，结果都不属于请求方。继承请求方的标记会误报来源，因此每个结果都单独声明。

## 嵌套与并发

子智能体可以嵌套。`SubagentStarted` 上的 `parentSubagentRunId` 将子智能体关联到外层子智能体。没有父级链接的子智能体直接属于本次运行。

子智能体还可以**并发**运行，这是检验实现是否真正可用的关键。当三个子智能体同时流式输出时，它们的事件交错到达，只能靠来源标记区分。尤其应注意以下情况。

* 两个子智能体可以同时有尚未结束的文本消息。客户端必须分别跟踪，不能假设同一时刻只有一条进行中的消息。
* 子智能体的 `SubagentFinished` 只关闭它自己打开的流，不会关闭兄弟节点或父节点的流。
* 父节点可以先于子节点结束。因此 `parentSubagentRunId` 指向已结束的子智能体也是有效的。

### 并发与片段简写

`TextMessageChunk`、`ToolCallChunk`、`ReasoningMessageChunk` 事件是一种简写。客户端自动生成 START、CONTENT、END 边界，省略 ID 的片段表示“与上一个相同”。并发时，“上一个”只在**每个子智能体内部**才有明确含义，因此简写在发送方子智能体自己的流中解析，范围不扩展到整次运行。

生产方需要注意一条规则。片段既无 ID 又无 `subagentRunId` 时，若父智能体有同类未关闭流，则归入该流，因为没有标记表示父智能体。否则归入唯一同类未关闭流。若多个子智能体的流均可能匹配，客户端将拒绝该片段，避免猜测。**并发流式传输时应为每个片段标明来源**，或重复提供 ID。

## 客户端执行的规则

以下规则*仅在对应事件出现时适用*。单独标明来源就是完整有效的子智能体用法，因此没有任何规则要求事件流必须发送生命周期事件。

* `SubagentFinished` 和 `SubagentError` 必须指向当前活跃的子智能体。同一运行中不得启动同一个子智能体两次。生命周期事件必须包含模式要求的字段，即三种事件都带 `subagentRunId`，`SubagentStarted` 带 `name`，`SubagentError` 带 `message`。即使进程内生产方绕过传输层模式校验，客户端也会执行这项检查。
* 延续和关闭事件必须与实体创建时的所有者一致。某个子智能体开启的文本消息不能由另一个子智能体续写。
* 重放的历史也会确定所有者。`MessagesSnapshot` 中的消息及其携带的每次工具调用归属于消息所标明的 `subagentRunId`，缺省表示父智能体。若后续事件以不同所有者重新打开同一 ID，客户端会拒绝，处理方式与第二次开启时发生冲突相同。
* 工具调用属于其 `parentMessageId` 所指的助手消息。`ToolCall` 本身没有来源字段。如果 `ToolCallStart` 显式指定的 `subagentRunId` 与该消息的所有者冲突，就无法准确表示，因此客户端会拒绝。未标记的工具调用继承父消息的所有者。
* 步骤的作用域限于开启它的智能体。子智能体无法关闭父节点或兄弟节点的步骤。
* 所有已启动的子智能体都必须在 `RunFinished` 之前关闭。

以下几项特意**不强制检查**，因为协议没有作此要求。

* **用来标明来源的 `subagentRunId` 无需事先启动。** 协议支持仅标明来源而不发送生命周期事件，因此客户端不得将未声明的标识符视为错误。界面应按收到的 ID 分组，缺少 `name` 时直接显示 ID。
* `parentSubagentRunId` 只需指向已启动过的子智能体，无需仍处于活跃状态。父节点完全可以先于子节点结束。
* 可以接受标记为来自已结束子智能体的事件。即使子智能体已结束，延续事件仍携带所属子智能体的标记。
* 只要求在 `RunFinished` 前关闭，`RunError` 前无需关闭。运行中止时存在未关闭的子智能体是正常情况。
* 接受带来源标记的状态事件。生产方可以自行决定在委派过程中不发送这类事件，协议并未作此规定。见[来源标记只记录出处，不赋予所有权](#attribution-is-provenance-not-ownership)。

## 兼容性

> [!WARNING]
>
> **旧版客户端会直接拒绝生命周期事件。** 增加来源标记是
> 安全的，因为客户端能容忍 `subagentRunId` 这样的未知*字段*。但
> `SubagentStarted`、`SubagentFinished` 和 `SubagentError` 属于未知的*事件
> 类型*，尚不支持子智能体的旧客户端在解码时就会失败，
> 此时应用代码尚未执行，因而无法
> 在客户端过滤掉这些事件。
>
> 若某些消费方尚不支持子智能体，生产方不得向它们
> 发送生命周期事件。

两个方向的兼容性行为不同，需要分别说明。

### 新智能体与旧客户端通信

生命周期事件会破坏兼容性，因此必须**由生产方显式启用**。支持子智能体的集成会提供默认关闭的开关。LangGraph 集成中的开关为 `subagent_visibility`。

```python theme={null}
agent = LangGraphAgent(
    name="my-agent",
    graph=graph,
    subagent_visibility="attributed",
)
```

取值决定客户端能看到什么。默认的 `"inline"` 不发送生命周期事件或 `subagentRunId`，`MessagesSnapshot` 不会收到任何子智能体相关信息。事件流与引入子智能体之前完全一致，包括把子智能体的文本呈现为父智能体的工作。`"attributed"` 发送本文描述的全部信息。`"hidden"` 完全隐藏子智能体内部的流，客户端只能看到父智能体发起子智能体的工具调用、调用结果及父智能体自己的回复。请在所有消费方都升级后再启用 `"attributed"`。

只标明来源是更稳妥的过渡方案，因为不认识这个字段的客户端会忽略它。需要分组又不想破坏兼容性的生产方可以只标记事件，完全跳过生命周期事件。

### 新客户端与旧智能体通信

这种情况会自动处理。TypeScript 客户端根据智能体报告的版本插入兼容层，**双向**生效。

* **客户端 → 智能体。** 兼容层从发出的输入消息中移除 `subagentRunId`，避免向旧智能体发送无法理解的来源信息。这是最关键的一环，因为重放的消息历史或新版客户端写入的持久化线程确实可能包含该字段。
* **智能体 → 客户端。** 兼容层也会丢弃 `SubagentStarted`、`SubagentFinished`、`SubagentError`，并从所有剩余事件中移除 `subagentRunId`，包括 `MessagesSnapshot` 中的消息和 `RunStarted` 回显的输入。这属于防御性规范化处理。报告版本早于子智能体支持的智能体本来就不应该发送这些内容，因此这一步主要防范混合或经代理转发的处理管道。

第二个方向的后果值得留意。兼容层后面的消费方收到的是**扁平、没有来源标记的流**，即使上游曾标明来源也一样。要让来源信息到达界面，智能体必须报告支持子智能体的版本。

## 支持情况

| SDK | 支持情况 |
| - | - |
| TypeScript | 事件、来源标记、校验、订阅者钩子、protobuf |
| Python | 事件和来源标记 |
| .NET | 事件、来源标记、校验、protobuf |

TypeScript 和 .NET 的二进制 protobuf 传输均支持子智能体来源标记，二者使用同一模式生成，因此事件流跨语言往返传输后仍能保留来源。

### 已知限制

* **protobuf 只覆盖部分事件类型。** 36 种事件中有 19 种映射到 protobuf，包括三种子智能体事件、文本消息、工具调用的开始、参数和结束事件、状态、步骤和运行系列，以及 `MessagesSnapshot`、`Raw` 和 `Custom`。其余事件均无法编码，其中有几种能携带来源信息，包括 `ToolCallResult`、推理系列和活动事件。片段简写也无法编码。`TextMessageChunk` 和 `ToolCallChunk` 虽然有携带 `subagent_run_id` 的消息定义，却没有可选中它们的 `EventType` 枚举项，`ReasoningMessageChunk` 则完全没有 proto 消息。这些限制在支持子智能体之前就已存在。
* **.NET 会丢失不同子智能体并行调用工具时的第二个所有者。** 将运行转换为 `Microsoft.Extensions.AI` 消息时，相邻的工具调用合并到同一个 `ChatMessage`。AG-UI 按消息标记来源，因此只有第一个所有者被保留。这是当前实现的局限，理论上可以解决。提供商只要求相邻排列，采用交错排列也能在满足要求的同时保留来源。

## 另请参阅

* [事件](https://docs.ag-ui.com/concepts/events.md) 列出包括子智能体事件在内的完整事件目录
* [消息](https://docs.ag-ui.com/concepts/messages.md) 介绍消息如何标明来源
* [状态](https://docs.ag-ui.com/concepts/state.md) 解释状态为何以运行为作用域


本文档使用开发者文档平台 [Mintlify](https://mintlify.com) 构建并托管。