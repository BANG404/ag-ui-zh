# Event Streams

> The eight event families, and who reacts to each — Draft

> [!WARNING]
>
> **Draft.** This is the working draft of the next AG-UI version (1.1). It can
> still change, and no SDK implements it yet. The current release is
> [1.0](https://docs.ag-ui.com/spec/1.0.md); see [Key Changes](https://docs.ag-ui.com/spec/draft/changelog.md) for what the
> draft changes.

Everything a producer has to say arrives as events, in eight families. Each
family binds one of the [event patterns](https://docs.ag-ui.com/spec/draft/basic/patterns.md) and adds
its own rules; each is addressed to a different part of the consumer:

| Family | Events | Pattern | Consumed by |
| - | - | - | - |
| [Runs and steps](https://docs.ag-ui.com/spec/draft/events/lifecycle.md) | `RUN_STARTED` · `RUN_FINISHED` · `RUN_ERROR` · `STEP_STARTED` · `STEP_FINISHED` | lifecycle | the client itself |
| [Text messages](https://docs.ag-ui.com/spec/draft/events/text-messages.md) | `TEXT_MESSAGE_*` | streaming | the UI |
| [Tool calls](https://docs.ag-ui.com/spec/draft/events/tool-calls.md) | `TOOL_CALL_*` | streaming | the application |
| [Reasoning](https://docs.ag-ui.com/spec/draft/events/reasoning.md) | `REASONING_*` | streaming | the UI |
| [State](https://docs.ag-ui.com/spec/draft/events/state.md) | `STATE_SNAPSHOT` · `STATE_DELTA` · `MESSAGES_SNAPSHOT` | snapshot–delta | the application store |
| [Activity](https://docs.ag-ui.com/spec/draft/events/activity.md) | `ACTIVITY_SNAPSHOT` · `ACTIVITY_DELTA` | snapshot–delta | the UI |
| [Subagents](https://docs.ag-ui.com/spec/draft/events/subagents.md) | `SUBAGENT_STARTED` · `SUBAGENT_FINISHED` · `SUBAGENT_ERROR` | lifecycle | the client itself |
| [Passthrough](https://docs.ag-ui.com/spec/draft/events/passthrough.md) | `RAW` · `CUSTOM` | standalone | the application, opt-in |

The thirty-one event types these families comprise are enumerated on
[The Event Model](https://docs.ag-ui.com/spec/draft/basic.md), and their shapes are the
[schema](https://docs.ag-ui.com/spec/draft/schema.md)'s. Only the run lifecycle is mandatory for a
producer — every other family is a feature it emits when it has something to
say with it. A consumer MUST accept all of them: an event from a family a
consumer has no use for is still a well-formed event, not
[unrecognised material](https://docs.ag-ui.com/spec/draft/basic/processing.md).

> [card] [Runs and steps](https://docs.ag-ui.com/spec/draft/events/lifecycle.md)
>
> When a run begins and ends, and how steps mark its phases.

> [card] [Text messages](https://docs.ag-ui.com/spec/draft/events/text-messages.md)
>
> The conversation itself, streamed as it is generated.

> [card] [Tool calls](https://docs.ag-ui.com/spec/draft/events/tool-calls.md)
>
> The agent proposes, the application disposes.

> [card] [Reasoning](https://docs.ag-ui.com/spec/draft/events/reasoning.md)
>
> The model's thinking, streamed, and the encrypted artefacts that
> round-trip it.

> [card] [State](https://docs.ag-ui.com/spec/draft/events/state.md)
>
> Shared state and the conversation, replaced and amended.

> [card] [Activity](https://docs.ag-ui.com/spec/draft/events/activity.md)
>
> Structured progress a UI renders outside the transcript.

> [card] [Subagents](https://docs.ag-ui.com/spec/draft/events/subagents.md)
>
> Attribution, ownership, nesting, and how delegated work terminates.

> [card] [Raw and custom events](https://docs.ag-ui.com/spec/draft/events/passthrough.md)
>
> The escape hatches, and their limits.


This documentation is built and hosted on [Mintlify](https://mintlify.com), a developer documentation platform.