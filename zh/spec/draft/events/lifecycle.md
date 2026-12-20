# 运行与步骤

> 运行的起止、期间允许的行为以及如何用步骤标记阶段 — 草案

> [!WARNING]
>
> **草案。** 这是 AG-UI 下一版本（1.1）的工作草案，内容仍可能变化，目前尚无 SDK 实现。当前正式版为 [1.0](https://docs.ag-ui.com/spec/1.0.md)，草案的变化见[主要变更](https://docs.ag-ui.com/spec/draft/changelog.md)。

消费方发送 [`RunAgentInput`](https://docs.ag-ui.com/spec/draft/basic/run-input)，生产方以事件流响应，包含一次或多次运行。请求的运行之前可能有历史回放。本页说明运行何时起止及边界的含义。运行*内部*的排序规则见[事件模式](https://docs.ag-ui.com/spec/draft/basic/patterns.md)。

## 运行

流必须以 `RUN_STARTED` 或 `RUN_ERROR` 开始。生产方不得先发其他事件，否则消费方必须判为协议违规。允许以 `RUN_ERROR` 开始，是因为运行可能在启动前就失败。例如传输层无法联系智能体时，需要报告故障，却没有可归属的运行。

```mermaid theme={null}
stateDiagram-v2
    [*] --> Active: RUN_STARTED
    [*] --> Failed: RUN_ERROR
    Active --> Closed: RUN_FINISHED
    Active --> Failed: RUN_ERROR
    Closed --> Active: RUN_STARTED (a new run)
    Closed --> Failed: RUN_ERROR (late failure)
    Failed --> Active: RUN_STARTED (a new run)
```

### `RUN_STARTED`

开启运行。包含运行标识符以及生产方按[版本规则](https://docs.ag-ui.com/spec/draft/basic/versioning.md#version-negotiation)声明的 `protocolVersion`。可回显启动输入，让未发起请求的消费方也知道请求内容。智能体另起独立运行调用其他智能体时，`parentRunId` 指明父运行。此时被调用者不是同一运行中的[子智能体](https://docs.ag-ui.com/spec/draft/events/subagents.md)。

### `RUN_FINISHED`

关闭未失败的运行并报告结束方式。

* `outcome` 区分正常完成、中断等待外部输入和完成前被停止。缺省表示成功。中断结果及后续处理见[中断与恢复](https://docs.ag-ui.com/spec/draft/basic/patterns/interrupt-resume.md)，取消结果见[下文](#cancelled-runs)。结果反映生产方已知的结束原因。因[前端工具调用](https://docs.ag-ui.com/spec/draft/events/tool-calls.md#frontend-tools)停止算作已完成，成功结果可在 `pendingToolCallIds` 中列出未答调用，是否继续线程由应用决定。
* 生产方不得发送模式未定义的结果值。
* `result` 可选，若运行有返回值则用于承载该值。
* `usage` 可选，按[下述核算方法](#token-usage)报告词元用量，每个提供方和模型组合一条记录。只需总量的消费方将各项相加即可。

消费方不认识的结果按普通未知内容剔除。剔除可选字段等同于缺省，而缺省表示成功，因此消费方无需区分真正完成与因其发布后新增的原因而结束的运行。

> [!NOTE]
>
> 这限制了新增结果的作用。新版增加的终态会被旧消费方当作成功。若希望旧消费方*注意到*新结束方式，就不能只用 `outcome`，还要通过它们已经重视的载体表达。因此 1.0 已定义下述取消结果，若以后才新增，所有 1.0 消费方都会把已取消当成已完成。

### 已取消的运行

用户、应用代码或生产方强制执行的限制都可能在运行完成前主动叫停。运行未失败，也不在等待，但并未完成。为避免消费方将部分工作呈现为全部工作，协议用取消结果明确标识这种结束方式。

* 因非故障原因在完成前停止时，生产方必须用携带取消结果的 `RUN_FINISHED` 关闭运行。不得报告成功，无论是显式成功还是省略结果。
* 所有运行关闭规则都适用。与成功结束一样，生产方必须先关闭运行开启的消息、工具调用、步骤和子智能体，再发送取消的 `RUN_FINISHED`。关闭工具调用只表示参数文本传输完毕，不保证有效，因此参数传输中途被截断也要照常关闭。无法解析的参数由应用按[工具调用规则](https://docs.ag-ui.com/spec/draft/events/tool-calls.md#tool_call_end)决定如何处理。若叫停时流已被拆除，无法依次关闭，生产方应改报 `RUN_ERROR`，表示运行未能正常结束。
* 已取消的运行没有返回值，应省略 `result`。`usage` 可以报告停止前累积的词元。
* 已取消的运行不等待任何输入，结果不含中断。同一线程的下一次运行是普通新运行，无需恢复。
* 消费方不得把已取消的运行呈现为成功或失败。用户要求停止并非需要显示的错误。与 `RUN_ERROR` 一样，停止前交付的内容仍有效。如何告知停止由消费方决定。

取消是生产方对其正在执行的运行所作的报告。若消费方自行关闭连接或停止读取，它遇到的是[运行被截断](https://docs.ag-ui.com/spec/draft/basic/transports.md#truncation)。未收到结尾时不得合成任何 `RUN_FINISHED`，包括取消结果。

### `RUN_ERROR`

结束失败的运行。`message` 向人说明原因，`code` 可选，为机器可读的开放字符串，协议未规定词表。`usage` 可按与 `RUN_FINISHED` 相同的[核算方法](#token-usage)报告失败前累积的词元。

`RUN_ERROR` 是格式正确的事件，表示生产方报告自身故障，消费方应接受。将运行视为失败意味着消费方必须向应用代码报告失败，且不得报告成功。启动运行的调用可以抛出异常、返回失败结果或通过回调报告，具体由实现决定。

### 词元用量

`RUN_FINISHED` 和 `RUN_ERROR` 的 `usage` 按提供方与模型组合各用一条 [`TokenUsage`](https://docs.ag-ui.com/spec/draft/schema#tokenusage) 记录模型调用消耗。各提供方计数不同，有的将缓存提示词元计入输入，有的单列，还有的将推理与普通输出分开。协议统一核算方式，生产方负责转换。每项计数是总量或某个总量的具名子集。

* `inputTokens` 包括所有计费提示词元，无论是否命中或写入缓存，也不限于文本。`outputTokens` 包括所有生成的词元，含推理词元。
* `cachedInputTokens`（缓存读取）、`cacheWriteInputTokens`（缓存写入）和 `reasoningTokens` 都已包含在上述总数中，不额外相加。缓存读写两项互不重叠。若提供方单列某项且总量未含该项，生产方必须先将其计入总量再报告。已包含时不得重复计入。
* `totalTokens` 等于 `inputTokens` 加 `outputTokens`。生产方可以自行计算，不得照搬采用不同口径的提供方总数。
* 计数缺省表示提供方没有报告，零表示明确报告为零。生产方不得在没有数据时填零，消费方不得将缺省解读为零。

以运行作为核算边界。

* 用量涵盖本次运行内的所有模型调用，包括[子智能体](https://docs.ag-ui.com/spec/draft/events/subagents.md)的调用。子智能体事件不单独报告用量。
* 通过 `parentRunId` 关联的独立子运行在自己的终止事件上报告用量。父运行不得计入该用量。
* [恢复](https://docs.ag-ui.com/spec/draft/basic/patterns/interrupt-resume.md)被中断运行时，只报告本次实际调用。中断运行已经单独报告。需要线程总量时，消费方累加线程内各次运行。

消费方若只需总数，可跨条目和运行累加 `totalTokens`。若需计算费用，各项明细可分别套用缓存读、缓存写、推理的价格，并避免重复计费。

### 运行关闭后

运行以 `RUN_FINISHED` 或 `RUN_ERROR` 结束，随后进入关闭状态。关闭后遵循以下规则。

* 除下述两种事件外，生产方不得再为该运行发送事件。
* 生产方可以发送 `RUN_STARTED`，在同一流上开启新运行。
* 生产方可以在 `RUN_FINISHED` 后发送 `RUN_ERROR`，报告已宣告成功后才显现的故障，例如刷新缓冲区时发生的传输错误。此时消费方必须将运行视为失败。
* 生产方在 `RUN_ERROR` 后只能发送 `RUN_STARTED`。

消费方必须拒绝运行关闭后到达的其他任何事件。

### 同一流上的多次运行

同一条流可以按顺序承载多次运行，常见于线程回放。生产方必须先关闭当前运行，再开启下一次运行。运行仍活跃时收到 `RUN_STARTED` 属于违规。

同一流的多次运行之间会累积消息并保留[状态](https://docs.ag-ui.com/spec/draft/events/state.md)，直到事件将其替换。生产方重述消费方输入已包含的历史时必须使用快照。`MESSAGES_SNAPSHOT` 按 ID 对齐，`STATE_SNAPSHOT` 整体替换，使重复传递保持幂等。重新流式发送已有消息会追加内容，因此三阶段流式事件仅用于新内容。

已开启的消息、工具调用、步骤和活跃子智能体等运行级跟踪信息不会跨越边界。`RUN_FINISHED` 要求此前全部关闭，`RUN_ERROR` 则随运行一并结束所有未关闭条目。新运行开始时没有开启的条目。

## 步骤

步骤标记运行阶段，便于界面显示进度。`STEP_STARTED` 开启步骤，`STEP_FINISHED` 关闭步骤，通过 `stepName` 匹配。

* 生产方不得开启名称已在使用的步骤，也不得结束未开启的步骤。
* 生产方开启的每个步骤都必须在运行结束前关闭。
* 步骤只是标注一段流的标签，不是容器。步骤之间以及与运行内其他活动都可重叠。

## 数据类型

事件结构由[模式参考](https://docs.ag-ui.com/spec/draft/schema.md)定义，包括 [`RunStartedEvent`](https://docs.ag-ui.com/spec/draft/schema#runstartedevent)、[`RunFinishedEvent`](https://docs.ag-ui.com/spec/draft/schema#runfinishedevent)（含 [`RunFinishedOutcome`](https://docs.ag-ui.com/spec/draft/schema#runfinishedoutcome)）、[`RunErrorEvent`](https://docs.ag-ui.com/spec/draft/schema#runerrorevent)、[`StepStartedEvent`](https://docs.ag-ui.com/spec/draft/schema#stepstartedevent)、[`StepFinishedEvent`](https://docs.ag-ui.com/spec/draft/schema#stepfinishedevent) 和 [`TokenUsage`](https://docs.ag-ui.com/spec/draft/schema#tokenusage)。

## 错误处理

消费方要区分两类运行异常结束的情况。

**消费方拒绝流**表示它检测到协议违规。生产方违反本页禁令时均属致命错误，例如 `RUN_STARTED` 前出现不允许的事件、关闭后出现两类例外以外的事件、嵌套的 `RUN_STARTED`、步骤开闭不匹配，或收到 `RUN_FINISHED` 时仍有未关闭条目。此时问题在生产方，流不可信。

**运行自行报告失败**时，合规生产方用 `RUN_ERROR` 表明工作未成功。流格式正确，消费方按上述规则接受。

消费方不得混淆两者。无论哪种失败，先前交付的内容都保留。`RUN_ERROR` 表示运行未完成，并不否定已经发生的事件。


本文档由开发者文档平台 [Mintlify](https://mintlify.com) 构建并托管。