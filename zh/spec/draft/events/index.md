# 事件流

> 八个事件族及其响应方 — 草案

> [!WARNING]
>
> **草案。** 这是 AG-UI 下一版本（1.1）的工作草案，内容仍可能变化，目前尚无 SDK 实现。当前正式版为 [1.0](https://docs.ag-ui.com/spec/1.0.md)，草案的变化见[主要变更](https://docs.ag-ui.com/spec/draft/changelog.md)。

生产方通过八个事件族传递所有信息。每个事件族都采用一种[事件模式](https://docs.ag-ui.com/spec/draft/basic/patterns.md)并补充专属规则，分别由消费方不同部分处理。

| 事件族 | 事件 | 模式 | 消费方 |
| - | - | - | - |
| [运行与步骤](https://docs.ag-ui.com/spec/draft/events/lifecycle.md) | `RUN_STARTED` · `RUN_FINISHED` · `RUN_ERROR` · `STEP_STARTED` · `STEP_FINISHED` | 生命周期 | 客户端自身 |
| [文本消息](https://docs.ag-ui.com/spec/draft/events/text-messages.md) | `TEXT_MESSAGE_*` | 流式传输 | 界面 |
| [工具调用](https://docs.ag-ui.com/spec/draft/events/tool-calls.md) | `TOOL_CALL_*` | 流式传输 | 应用 |
| [推理](https://docs.ag-ui.com/spec/draft/events/reasoning.md) | `REASONING_*` | 流式传输 | 界面 |
| [状态](https://docs.ag-ui.com/spec/draft/events/state.md) | `STATE_SNAPSHOT` · `STATE_DELTA` · `MESSAGES_SNAPSHOT` | 快照与增量 | 应用状态存储 |
| [活动](https://docs.ag-ui.com/spec/draft/events/activity.md) | `ACTIVITY_SNAPSHOT` · `ACTIVITY_DELTA` | 快照与增量 | 界面 |
| [子智能体](https://docs.ag-ui.com/spec/draft/events/subagents.md) | `SUBAGENT_STARTED` · `SUBAGENT_FINISHED` · `SUBAGENT_ERROR` | 生命周期 | 客户端自身 |
| [透传](https://docs.ag-ui.com/spec/draft/events/passthrough.md) | `RAW` · `CUSTOM` | 独立 | 应用，按需启用 |

八个事件族的 31 种类型列于[事件模型](https://docs.ag-ui.com/spec/draft/basic.md)，结构见[模式](https://docs.ag-ui.com/spec/draft/schema.md)。生产方只需实现运行生命周期，其他事件族按需发送。消费方必须接受全部事件族。即使某事件族对它无用，其中格式正确的事件也不属于[未知内容](https://docs.ag-ui.com/spec/draft/basic/processing.md)。

> [运行与步骤](https://docs.ag-ui.com/spec/draft/events/lifecycle.md)
>
> 运行何时开始和结束，如何用步骤标记阶段。

> [文本消息](https://docs.ag-ui.com/spec/draft/events/text-messages.md)
>
> 边生成边传输的会话内容。

> [工具调用](https://docs.ag-ui.com/spec/draft/events/tool-calls.md)
>
> 智能体提出调用，应用决定如何处理。

> [推理](https://docs.ag-ui.com/spec/draft/events/reasoning.md)
>
> 模型的流式推理及用于往返传递的加密产物。

> [状态](https://docs.ag-ui.com/spec/draft/events/state.md)
>
> 共享状态与会话的替换和修改。

> [活动](https://docs.ag-ui.com/spec/draft/events/activity.md)
>
> 界面在对话记录之外呈现的结构化进度。

> [子智能体](https://docs.ag-ui.com/spec/draft/events/subagents.md)
>
> 归属、所有权、嵌套和委派工作的终止。

> [原始与自定义事件](https://docs.ag-ui.com/spec/draft/events/passthrough.md)
>
> 扩展途径及其限制。


本文档由开发者文档平台 [Mintlify](https://mintlify.com) 构建并托管。