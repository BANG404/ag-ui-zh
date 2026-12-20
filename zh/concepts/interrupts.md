# 中断

> 智能体与用户交互协议中由人参与的暂停与恢复

智能体有时需要暂停，例如在执行敏感操作前征得人工批准、请求结构化输入，或等待带外策略决策。AG-UI 采用**支持中断的运行生命周期**。在这种终止模型中，本次运行以中断结束，客户端发起新运行，分别携带对各项中断的响应。

## 生命周期

```mermaid theme={null}
sequenceDiagram
  participant Agent
  participant Client as Client App

  Note over Agent,Client: Run 1 begins
  Agent-->>Client: RunStarted (runId: r1)
  Agent-->>Client: ...ToolCall* / TextMessage* / StateSnapshot...
  Note over Agent,Client: Agent needs user input — emit snapshot, then interrupt
  Agent-->>Client: RunFinished { outcome: { type: "interrupt", interrupts: [...] } }

  Note over Agent,Client: User resolves interrupts
  Client-->>Agent: RunAgentInput { threadId, resume: [{interruptId, status, payload?}, ...] }

  Note over Agent,Client: Run 2 begins; resume[].interruptId links back to run 1's interrupts
  Agent-->>Client: RunStarted (runId: r2)
  Agent-->>Client: ...continue / ToolCallResult / ...
  Agent-->>Client: RunFinished { outcome: { type: "success" }, result }
```

## 运行结果

`RunFinished` 携带可选字段 `outcome`，其类型为可辨识联合，各变体的专属数据嵌套在内部。

* **省略**供旧版兼容使用，按正常完成处理。尚不支持中断的旧 AG-UI 客户端仍会发送这种结构，新版读取方应接受它。
* `{ type: "success" }` 表示运行正常完成。为向后兼容，可选字段 `result` 仍在事件根级别。
* `{ type: "interrupt", interrupts: [...] }` 表示运行暂停并等待用户输入。`interrupts` 是非空数组，放在结果内部，随需要它的变体一起传输。

```typescript theme={null}
type RunFinishedOutcome =
  | { type: "success" }
  | { type: "interrupt"; interrupts: Interrupt[] }

type RunFinishedEvent = {
  type: "RUN_FINISHED"
  threadId: string
  runId: string
  result?: unknown
  outcome?: RunFinishedOutcome
}
```

由于 `outcome` 可选，不支持中断的旧版生产方即使没有 `outcome` 字段，所发事件仍能通过新模式中 `RunFinished` 事件的校验。客户端只需在关心中断变体时检查 `outcome`。

## Interrupt 类型

```typescript theme={null}
type Interrupt = {
  id: string
  reason: string
  message?: string
  toolCallId?: string
  responseSchema?: JsonSchema
  expiresAt?: string
  metadata?: Record<string, any>
  subagentRunId?: string
}
```

| 字段 | 用途 |
| - | - |
| `id` | 关联中断、恢复、幂等处理和审计的键。 |
| `reason` | 用于分类路由的提示，见[原因分类](#reason-taxonomy)。 |
| `message` | 易读的提示文本，可作为通用界面的兜底内容。 |
| `toolCallId` | 将中断绑定到之前的 `ToolCall*` 序列。 |
| `responseSchema` | 预期 `resume.payload` 的 JSON Schema。 |
| `expiresAt` | 可选的 ISO-8601 有效期。过期恢复请求会产生 `RunError`。 |
| `metadata` | 格式自由的框架专属数据。 |
| `subagentRunId` | 触发中断的子智能体。根智能体触发时省略。一次运行可能包含多个子智能体的中断，因此按中断分别标明来源。若生产方发送子智能体生命周期事件，还会用 `outcome: { type: "suspended" }` 结束子智能体。生命周期事件可选，因此只在这里标明来源同样有效，详见[子智能体](https://docs.ag-ui.com/concepts/subagents.md#suspension)。 |

## 恢复运行

同一线程的下一个 `RunAgentInput` 携带 `resume` 数组。

```typescript theme={null}
type RunAgentInput = {
  // ... existing fields
  resume?: Array<{
    interruptId: string
    status: "resolved" | "cancelled"
    payload?: any
    metadata?: Record<string, any>
  }>
}
```

* `resolved` 表示用户已响应。`payload` 携带响应，按中断的 `responseSchema` 校验。拒绝通过载荷表达，例如 `{ approved: false }`，无需单独的状态值。
* `cancelled` 表示用户放弃操作，没有提供有效输入。应省略 `payload`。
* `metadata` 是描述响应的可选封装数据，例如证明人工决策未遭篡改的签名或路由键。`payload` 则是智能体请求并据此采取行动的答案。可自定义键，键值允许任意 JSON 值，包括 `null`。对象本身可以缺省，若存在则必须是对象，不能是 `null`。`ag-ui` 键保留给 AG-UI。两种状态均允许使用该字段。

## 契约规则

1. **同一线程。** 恢复请求必须使用与中断运行相同的 `threadId`。
2. **恢复关联。** `resume[].interruptId` 必须引用中断运行 `interrupts[]` 中的某个 `id`。`parentRunId` 与此独立，保留 AG-UI 既有的分支和时间回溯语义。
3. **覆盖所有待处理中断。** 单个 `resume` 数组必须回应上次运行的每一项待处理中断。协议不支持部分恢复。
4. **待处理中断会阻止新输入。** 线程如有未解决的中断，其任何 `RunAgentInput` 都必须携带回应这些中断的 `resume`。收到不符合要求的输入时，智能体必须发送 `RunError`。
5. **幂等性。** 相同 `(threadId, interruptId, status, payload)` 的恢复请求必须可安全重放。
6. **载荷校验。** 若中断声明了 `responseSchema`，智能体可以校验对应恢复请求的 `payload`，不匹配时发送 `RunError`。客户端应在提交前校验。
7. **强制执行有效期。** 超过中断的 `expiresAt` 后，客户端不得提交恢复请求。过期请求会产生 `RunError`。
8. **妥善处理。** 恢复载荷缺失或无效时，智能体应通过 `RunError` 报告，避免静默失败。

## 中断边界的状态

发生中断时，智能体必须通过 `StateSnapshot` 和 `MessagesSnapshot` 事件发送恢复所需的全部状态，然后**再**发送携带中断的 `RunFinished` 事件。

这条规则使协议独立于具体恢复方式。重放式恢复（根据消息和状态重建上下文）与检查点式恢复（恢复挂起的协程）必须表现出相同的可观察行为。框架原生的检查点机制属于实现优化，协议契约并不要求它。

## 错误处理

`RunError` 是唯一的错误事件。`outcome` 枚举没有 `"error"` 值。以下中断相关错误会产生 `RunError`。

* 恢复请求到达时已超过中断的 `expiresAt`。
* 恢复载荷未通过 `responseSchema` 校验。
* 恢复请求引用的 `interruptId` 无法与智能体中的记录关联。
* 恢复请求未回应所有待处理中断（违反规则 3）。
* 有待处理中断的线程收到的 `RunAgentInput` 缺少 `resume`（违反规则 4）。

## 原因分类

`reason` 是必填字符串。规范定义了少量核心值，其余任意字符串均可用作扩展。

### 核心值

| 值 | 语义 | 常见配套字段 |
| - | - | - |
| `tool_call` | 中断绑定到某次工具调用，正在等待决策。 | 必须设置 `toolCallId`。 |
| `input_required` | 智能体需要结构化输入才能继续。 | 应设置 `responseSchema`。 |
| `confirmation` | 独立的是非决策，未绑定工具。 | `responseSchema` 可选，默认布尔值。 |

### 自定义原因

其他任意字符串均有效。智能体应按 `<framework>:<name>` 为自定义原因设置命名空间，例如 `langgraph:database_modification`、`mastra:workflow_suspend`。`core:` 前缀留给规范后续扩展。

### 客户端路由

* 客户端应根据已知核心值选择专用界面。
* 遇到未知原因时，客户端不得报错，应根据 `message`、`responseSchema` 和 `metadata` 渲染。

## 绑定工具的中断

中断携带 `reason: "tool_call"` 和 `toolCallId` 时，工具调用及其处理跨越两次运行。完整审计记录如下。

1. 中断运行中的 `ToolCallArgs`（智能体提议）。
2. 恢复运行中的 `RunAgentInput.resume` 载荷（用户决策和修改）。
3. 恢复运行中的 `ToolCallResult`（实际执行结果）。

恢复运行中智能体**不会**重新发送 `ToolCallStart`、`ToolCallArgs`、`ToolCallEnd`，而会针对原始 `toolCallId` 发送 `ToolCallResult`。

### 由服务器执行的工具

生产方可以使用 `metadata: { "ag-ui:tool-execution": "server" }` 标明中断绑定的工具由服务器执行。客户端在 `resume` 中发送用户的批准或拒绝决定，不得据此合成工具结果消息。服务器针对原始 `toolCallId` 提供实际执行结果。.NET 适配器会为原生工具审批请求发送此标记。

持久化或恢复待处理中断时，请保留这项元数据。缺少标记时无法据此判断工具由谁执行，现有前端完成契约保持不变。标记仅向客户端说明执行归属，不能充当授权凭据。服务器仍须校验决策，拒绝客户端为服务器执行的工具提交的结果。

### 修改后批准

对于支持修改后批准的工具绑定中断，建议采用以下 `responseSchema` 模式。

```json theme={null}
{
  "type": "object",
  "properties": {
    "approved": { "type": "boolean" },
    "editedArgs": {
      "type": "object",
      "description": "Full replacement of the tool args. Not merged."
    }
  },
  "required": ["approved"]
}
```

`editedArgs` 用于整体替换，不做局部合并。模式中存在该字段即为**能力信号**，表示客户端可以提供编辑界面。

## 示例

### 最简工具审批

智能体提出 `sendEmail` 后触发中断。

```json theme={null}
{
  "type": "RUN_FINISHED",
  "threadId": "thread-1",
  "runId": "run-1",
  "outcome": {
    "type": "interrupt",
    "interrupts": [
      {
        "id": "int-abc123",
        "reason": "tool_call",
        "message": "Send email to a@b.com with subject 'Hi'?",
        "toolCallId": "tc-001",
        "responseSchema": {
          "type": "object",
          "properties": { "approved": { "type": "boolean" } },
          "required": ["approved"]
        }
      }
    ]
  }
}
```

客户端提交恢复请求。

```json theme={null}
{
  "threadId": "thread-1",
  "runId": "run-2",
  "resume": [
    {
      "interruptId": "int-abc123",
      "status": "resolved",
      "payload": { "approved": true }
    }
  ]
}
```

智能体在 `run-2` 中继续执行，针对 `tc-001` 发送 `ToolCallResult`，然后发送 `RunFinished { outcome: { type: "success" } }`。

### 修改后批准（完整审计）

```json theme={null}
{
  "type": "RUN_FINISHED",
  "threadId": "thread-2",
  "runId": "run-10",
  "outcome": {
    "type": "interrupt",
    "interrupts": [
      {
        "id": "int-email-edit",
        "reason": "tool_call",
        "message": "Send email to a@b.com? You can edit the body before approving.",
        "toolCallId": "tc-42",
        "responseSchema": {
          "type": "object",
          "properties": {
            "approved": { "type": "boolean" },
            "editedArgs": {
              "type": "object",
              "properties": {
                "to": { "type": "string", "format": "email" },
                "subject": { "type": "string" },
                "body": { "type": "string" }
              }
            }
          },
          "required": ["approved"]
        },
        "metadata": {
          "langgraph": {
            "checkpointId": "ckpt-xyz",
            "nodeId": "tool_executor"
          }
        }
      }
    ]
  }
}
```

客户端携带修改恢复运行。

```json theme={null}
{
  "threadId": "thread-2",
  "runId": "run-11",
  "resume": [
    {
      "interruptId": "int-email-edit",
      "status": "resolved",
      "payload": {
        "approved": true,
        "editedArgs": {
          "to": "a@b.com",
          "subject": "Hi",
          "body": "Hi (revised per my note)"
        }
      }
    }
  ]
}
```

`tc-42` 的审计记录

* `run-10` `ToolCallArgs` 为原始提议。
* `run-11` `RunAgentInput.resume[0].payload.editedArgs` 为用户修改。
* `run-11` `ToolCallResult` 为实际结果。

### 并行中断

```json theme={null}
{
  "type": "RUN_FINISHED",
  "threadId": "thread-3",
  "runId": "run-20",
  "outcome": {
    "type": "interrupt",
    "interrupts": [
      {
        "id": "i-1",
        "reason": "tool_call",
        "toolCallId": "tc-a",
        "message": "Approve sendEmail to x@y.com?"
      },
      {
        "id": "i-2",
        "reason": "tool_call",
        "toolCallId": "tc-b",
        "message": "Approve sendEmail to y@z.com?"
      },
      {
        "id": "i-3",
        "reason": "tool_call",
        "toolCallId": "tc-c",
        "message": "Approve sendEmail to z@w.com?"
      }
    ]
  }
}
```

客户端批准两项，取消一项。

```json theme={null}
{
  "threadId": "thread-3",
  "runId": "run-21",
  "resume": [
    {
      "interruptId": "i-1",
      "status": "resolved",
      "payload": { "approved": true }
    },
    {
      "interruptId": "i-2",
      "status": "resolved",
      "payload": { "approved": true }
    },
    { "interruptId": "i-3", "status": "cancelled" }
  ]
}
```

在 `run-21` 中，智能体为 `tc-a` 和 `tc-b` 发送 `ToolCallResult`，并将 `tc-c` 视为未执行。

### 与工具无关的输入请求

```json theme={null}
{
  "type": "RUN_FINISHED",
  "threadId": "thread-4",
  "runId": "run-30",
  "outcome": {
    "type": "interrupt",
    "interrupts": [
      {
        "id": "int-form",
        "reason": "input_required",
        "message": "Please provide the quarterly filing details.",
        "responseSchema": {
          "type": "object",
          "properties": {
            "quarter": { "type": "string", "enum": ["Q1", "Q2", "Q3", "Q4"] },
            "year": { "type": "integer", "minimum": 2000 },
            "revenue": { "type": "number" }
          },
          "required": ["quarter", "year", "revenue"]
        },
        "expiresAt": "2026-04-20T17:00:00Z"
      }
    ]
  }
}
```

客户端响应

```json theme={null}
{
  "threadId": "thread-4",
  "runId": "run-31",
  "resume": [
    {
      "interruptId": "int-form",
      "status": "resolved",
      "payload": { "quarter": "Q1", "year": 2026, "revenue": 4200000 }
    }
  ]
}
```

## 框架集成

| 框架 | 包 | 中断支持 |
| - | - | - |
| LangGraph | `@ag-ui/langgraph` / `ag-ui-langgraph` | ✅ 接受 `RunAgentInput.resume[]`。可通过 `emitInterruptOutcome` 或 `emit_interrupt_outcome` 启用 `RunFinishedEvent.outcome = {type:"interrupt"}` 的发送，默认关闭，因为通过 `command.resume` 恢复的旧客户端看到结构化结果后会停止恢复。默认发送旧版 `CustomEvent(name="on_interrupt")`，可通过 `enableLegacyOnInterruptEvent: false` 关闭。可借助子类钩子自定义人机协作（HITL）转换。 |
| AWS Strands | `@ag-ui/aws-strands` | ✅ 通过 `RunFinishedEvent.outcome` 转发 Strands 原生中断。 |

## 相关内容

* [事件](https://docs.ag-ui.com/concepts/events.md) 介绍 `RunFinished` 如何融入整体事件流。
* [能力](https://docs.ag-ui.com/concepts/capabilities.md) 介绍智能体声明的 `humanInTheLoop.interrupts` 和 `humanInTheLoop.approveWithEdits` 标志。


本文档使用开发者文档平台 [Mintlify](https://mintlify.com) 构建并托管。