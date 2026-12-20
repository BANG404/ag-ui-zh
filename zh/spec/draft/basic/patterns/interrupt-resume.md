# 中断与恢复

> 本次运行如何请求外部输入，下次运行如何回答 — 草案

> [!WARNING]
>
> **草案。** 这是 AG-UI 下一版本（1.1）的工作草案，内容仍可能变化，目前尚无 SDK 实现。当前正式版为 [1.0](https://docs.ag-ui.com/spec/1.0.md)，草案的变化见[主要变更](https://docs.ag-ui.com/spec/draft/changelog.md)。

运行有时需要外部批准、凭据或选择。由于协议没有让消费方中途发送信息的通道，运行会直接结束，说明所需内容，由后续运行带回答案。

## 发起中断

需要外部输入时以 `RUN_FINISHED` 结束，`outcome` 取中断结果并携带一个或多个 `Interrupt` 对象。至少需要一个，否则消费方无从回答。

* 生产方不得把中断报告为成功。生产方主动*提问*、指明等待内容并由恢复条目回答时，只能以中断结束。调用[前端工具](https://docs.ag-ui.com/spec/draft/events/tool-calls.md#frontend-tools)后停止则按常规成功结束，在成功结果的 `pendingToolCallIds` 中列出未回答的调用，答案随下次输入的消息传递。若是*收到停止指令*，则以[取消结果](https://docs.ag-ui.com/spec/draft/events/lifecycle.md#cancelled-runs)结束，无需回答。
* 每个中断的 `id` 在运行内必须唯一，恢复条目据此回答。
* 中断的 `reason` 是开放字符串，协议不穷举原因。`message` 提供可读提示，`toolCallId` 指明待审批的工具调用，`responseSchema` 原样传递预期答案结构，供消费方生成表单。
* 子智能体中发起的中断可以包含其 `subagentRunId`，归属与相应挂起结果由[子智能体规则](https://docs.ag-ui.com/spec/draft/events/subagents.md)规定。

中断后运行即关闭，适用[运行生命周期](https://docs.ag-ui.com/spec/draft/events/lifecycle.md)的所有关闭规则，包括唯一允许迟到的事件，即报告关闭后才显现的故障的 `RUN_ERROR`。继续执行需要新运行。

## 恢复

后续运行在输入的 `resume` 列表中携带答案，每个已处理的中断对应一个 `ResumeEntry`。

* 每条记录的 `interruptId` 必须指向待继续运行中的中断，即本线程最近一次中断的运行。
* `status` 标明已回答还是已放弃，`payload` 以任意 JSON 值承载答案，`metadata` 仅描述响应信封，不属于答案。
* 恢复列表必须覆盖待继续运行的所有中断。每个中断都要回答或通过放弃状态明确放弃，省略不算放弃。*消费方*持有结束时 `RUN_FINISHED` 发来的中断并组装列表，始终能判断完整性，因此由它负责检查。如有遗漏，必须在启动运行和发送任何内容前拒绝输入，不得默默跳过。生产方无需检查或保留上次运行的信息。下文说明生产方收到不完整列表时的处理。放弃中断如何影响智能体工作由生产方决定。
* `expiresAt` 格式不限，由消费方判断*是否*过期。参考实现按日期解析，时间早于或等于当前时间即过期。规则约束判断结果，不限定解析方法。消费方判定过期后，中断不能再*回答*。与遗漏中断一样，必须在启动运行前拒绝这样的回答。为满足覆盖要求，过期中断仍可且必须明确放弃，这样线程才能继续。
* 线程与状态保持连续。恢复运行与普通[顺序运行](https://docs.ag-ui.com/spec/draft/events/lifecycle.md)相同，沿用 `threadId`、累积消息和中断时的状态。
* 词元用量分开计算。恢复运行的 `usage` [仅统计](https://docs.ag-ui.com/spec/draft/events/lifecycle.md#token-usage)自身模型调用，中断运行已在对应 `RUN_FINISHED` 中报告用量。

生产方将恢复条目视为所等候的答案，并把列表视作消费方的完整决定。无需记忆上次中断、逐项比对或为此保存跨运行状态。完全无状态也合规。

以下两类违规输入仍可能到达生产方。这里说明如何处理，并不允许消费方发送。

* **无法识别的条目**指向生产方未发起的中断。生产方应忽略该条目、发出警告并继续运行。

* **未覆盖的中断**仍待处理且没有对应条目。生产方可能保留了上次运行的检查点，或看到消息中需审批的工具调用既无结果也无回答。生产方不得因条目缺失就执行操作，也不得视为放弃。如果只发出警告便丢弃调用并报告成功，有缺陷的消费方就可能擅自放弃中断，违反覆盖规则的初衷。发现遗漏后必须保持中断开放。可在运行开始前按无效输入拒绝，例如以 `RUN_ERROR` 开流或在传输层拒绝请求。也可执行已有条目允许的工作，再以中断结果结束，附上未决中断供消费方再次回答。只要生产方知道仍有未答中断，就不得以成功结束。无法察觉遗漏的无状态生产方无此义务。

## 消息流

```mermaid theme={null}
sequenceDiagram
    participant User
    participant Application
    participant Agent

    Application->>Agent: RunAgentInput (runId: "run-1")
    Agent->>Application: RUN_STARTED
    Agent->>Application: TOOL_CALL_START ("transfer_funds") …
    Agent->>Application: RUN_FINISHED (outcome: interrupt,<br/>id: "int-1", toolCallId, responseSchema)
    Application->>User: renders the approval
    User->>Application: approves
    Application->>Agent: RunAgentInput (runId: "run-2",<br/>resume: [{interruptId: "int-1", payload}])
    Agent->>Application: RUN_STARTED … RUN_FINISHED
```

## 数据类型

[`RunFinishedInterruptOutcome`](https://docs.ag-ui.com/spec/draft/schema#runfinishedinterruptoutcome)、[`Interrupt`](https://docs.ag-ui.com/spec/draft/schema#interrupt) 和 [`ResumeEntry`](https://docs.ag-ui.com/spec/draft/schema#resumeentry) 由[模式参考](https://docs.ag-ui.com/spec/draft/schema.md)定义。`expiresAt` 若存在，惯例为 ISO 8601 时间戳，模式不限制格式。

## 错误处理

成功结果是封闭对象，模式会拒绝携带中断的成功结果。若运行并未继续被中断的运行，生产方按上述无法识别的条目处理恢复列表。


本文档由开发者文档平台 [Mintlify](https://mintlify.com) 构建并托管。