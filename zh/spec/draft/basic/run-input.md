# 运行输入

> 从应用发往智能体的唯一消息及各字段约束 — 草案

> [!WARNING]
>
> **草案。** 这是 AG-UI 下一版本（1.1）的工作草案，内容仍可能变化，目前尚无 SDK 实现。当前正式版为 [1.0](https://docs.ag-ui.com/spec/1.0.md)，草案的变化见[主要变更](https://docs.ag-ui.com/spec/draft/changelog.md)。

事件从生产方流向消费方。反向只有 `RunAgentInput`，在每次交互开始时发送一次。生产方通过它取得会话全部信息。所请求的运行在交互中排最后。若流回放线程历史，则[无需额外输入](https://docs.ag-ui.com/spec/draft/basic/transports.md#the-binding-contract)即可包含此前运行。

[模式](https://docs.ag-ui.com/spec/draft/schema.md#runagentinput)定义其结构，本页说明每个字段的约束。生产方可通过 `RUN_STARTED.input` 回显输入，让未发起请求的消费方也能看到请求内容。

## 身份标识

`threadId` 标识会话，`runId` 标识本次请求的运行，二者均必填。流中每次运行的两个身份边界事件 `RUN_STARTED` 和 `RUN_FINISHED` 都携带输入的 `threadId`，同一次运行的两个事件必须使用相同的 `runId`。请求的运行回显输入的 `runId`，回放的运行使用自己的 ID。若智能体启动另一智能体独立运行，可用 `parentRunId` 指明父运行。

## `protocolVersion`

模式将此字段设为可选，因为缺省可指示对端使用尚无版本字段的旧协议。但实现本版的消费方必须在这里声明所用版本，除非已知对端比该字段更早，为避免旧解析器拒绝才省略。生产方在 `RUN_STARTED` 中声明自己的版本，详见[版本管理](https://docs.ag-ui.com/spec/draft/basic/versioning.md#version-negotiation)。

## `messages`

必填。按顺序列出至今的会话。生产方必须将其视为提供给自己的完整历史，协议没有其他通道传递更早的轮次。

消息类型和内容结构由模式定义。多模态 [`ContentPart`](https://docs.ag-ui.com/spec/draft/schema#contentpart) 支持文本、图像、音频、视频和文档，可通过 URL、内联数据或[提供方文件句柄](#provider-file-handles)传递。用户消息以及回答[前端工具调用](https://docs.ag-ui.com/spec/draft/events/tool-calls.md#frontend-tools)的工具消息都可使用这些部分。另有两条行为规则。

* 若生产方无法使用某部分内容（如无视觉能力的模型收到图片），必须跳过并继续，不得因此让运行失败。若是在*发出*时降级导致内容丢失，则必须警告，见[版本管理](https://docs.ag-ui.com/spec/draft/basic/versioning.md)。
* 消费方发送前必须从 `messages` 中移除活动消息。它们只供消费方渲染，不会回传给生产方作为会话上下文。

### 提供方文件句柄

媒体部分的 `source` 标明字节位置。可以内联（`data`）、通过 URL 获取（`url`），或已保存在模型提供方并由其签发句柄（`file`），例如 OpenAI 或 Anthropic 文件 ID、Gemini 文件 URI 或只有提供方可读的存储 URL。之所以单设 [`file` 来源](https://docs.ag-ui.com/spec/draft/schema#filesource)，是因为句柄既不携带字节，也只能由签发方读取，放入 `url` 会诱使其他对端尝试获取。

* `file` 来源的 `value` 是不透明值。对端不得抓取、解析或从中读取协议方案，只能将句柄交给提供方或跳过该部分。
* 已知签发方时可用 `provider` 指明。智能体通常知道对接哪个提供方，因此该字段可选。若填写，应采用 [`TokenUsage.provider`](https://docs.ag-ui.com/spec/draft/schema#tokenusage) 使用的小写厂商 ID，以便对端发送前判断能否使用。
* 无法解析句柄时（签发方不同、未知或句柄过期），生产方仍须遵守第一条规则，跳过该部分并继续，不得让运行失败，且应说明原因。有效期由提供方决定，如需传递可放入该部分的 `metadata`。
* 来源分支是封闭集合。对端不认识的 `type` 无法通过校验，也无法继续传递。因此该分支必须从 1.0 起就纳入规范，否则 1.0 消费方将无法转发。

## `tools`

可选。应用为此次运行提供自己的工具，即*前端工具*，包括名称、描述和有参数时的参数模式。应用负责执行，调用时控制权跨越运行边界回到应用，往返流程见[工具调用](https://docs.ag-ui.com/spec/draft/events/tool-calls.md#frontend-tools)。

列表为空或缺省均表示没有工具。生产方必须将缺失的 `tools` 视为空列表，消费方可以省略空列表，无需发送 `[]`。

## `context`

可选。应用以描述和值的配对提供希望加入智能体上下文的信息。生产方应将每项都*注入*模型，作为本次运行的背景依据。具体采用系统提示、前言还是框架自己的上下文机制由生产方决定。这些内容供模型读取，不能只用于传输层记账。

与 `tools` 一样，省略等同于空列表。

## `state`

可选。运行初始状态即消费方上次确认的值，通常来自上次运行的[状态事件](https://docs.ag-ui.com/spec/draft/events/state.md)。缺少 `state` 时以空对象 `{}` 表示尚无约定内容。生产方发送状态增量时必须基于此值计算，直到自己首次发送快照将其替换。

## `forwardedProps`

可选。应用专用通道，原样透传至智能体。可为任意 JSON 值，但整体为 `null` 时应省略字段。保留载荷内部的空值。协议不赋予载荷含义，中间层不得修改。

## `resume`

可选。继续上次被中断的运行时，携带对那些中断的回答。条目及约束见[中断与恢复](https://docs.ag-ui.com/spec/draft/basic/patterns/interrupt-resume.md)。

## 错误处理

若生产方无法解析输入或已知字段的值违反模式，应在 `RUN_STARTED` 前通过传输层错误路径拒绝。运行未启动，没有可传递 `RUN_ERROR` 的事件流。具体拒绝方式由各[传输绑定](https://docs.ag-ui.com/spec/draft/basic/transports.md)决定。

未知输入成员不算格式错误。[处理模型](https://docs.ag-ui.com/spec/draft/basic/processing.md)的差异化规则也适用于此方向。生产方警告并剔除未知内容后继续运行，使旧生产方兼容新消费方的输入。


本文档由开发者文档平台 [Mintlify](https://mintlify.com) 构建并托管。