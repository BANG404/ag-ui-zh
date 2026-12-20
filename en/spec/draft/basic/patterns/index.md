# Event Patterns

> The ways a producer composes events into a stream — Draft

> [!WARNING]
>
> **Draft.** This is the working draft of the next AG-UI version (1.1). It can
> still change, and no SDK implements it yet. The current release is
> [1.0](https://docs.ag-ui.com/spec/1.0.md); see [Key Changes](https://docs.ag-ui.com/spec/draft/changelog.md) for what the
> draft changes.

This page defines the event patterns of the core protocol: the ways a producer
composes events into a stream. Every
[transport](https://docs.ag-ui.com/spec/draft/basic/transports.md) carries all of these patterns;
transports differ only in how events are framed and delivered.

The direction of the protocol is fixed. Events flow from producer to consumer;
the consumer speaks exactly once per exchange, by sending the
[run input](https://docs.ag-ui.com/spec/draft/basic/run-input.md) that opens it. A producer MUST NOT
require any mid-run message from the consumer — a run that needs outside input
ends, and the answer arrives on the next run: through an interrupt and its
resume entries, or through a
[frontend tool call](https://docs.ag-ui.com/spec/draft/events/tool-calls.md#frontend-tools) left
unanswered and answered in the next input's messages.

## Streaming

Long values arrive a piece at a time: a `*_START` opens an item, content
events extend it, a `*_END` closes it — or a chunked shorthand compresses the
three. Text messages, tool calls and reasoning messages all stream this way.

```mermaid theme={null}
sequenceDiagram
    participant Producer
    participant Consumer
    Producer->>Consumer: *_START (id)
    Producer->>Consumer: content (id, delta) ×N
    Producer->>Consumer: *_END (id)
```

See [Streaming Messages](https://docs.ag-ui.com/spec/draft/basic/patterns/streaming.md).

## Snapshot and delta

Values that evolve — agent state, activities, the conversation itself — are
carried as a snapshot that replaces and deltas that amend, with deltas
expressed as RFC 6902 JSON Patch.

```mermaid theme={null}
sequenceDiagram
    participant Producer
    participant Consumer
    Producer->>Consumer: *_SNAPSHOT (the whole value)
    Producer->>Consumer: *_DELTA (a patch) ×N
    Producer->>Consumer: *_SNAPSHOT (resynchronise)
```

See [Snapshots and Deltas](https://docs.ag-ui.com/spec/draft/basic/patterns/snapshots.md).

## Interrupt and resume

A run that needs something from outside — an approval, a missing value — ends
with an interrupt outcome, and the run that continues from it carries the
answers in its input.

```mermaid theme={null}
sequenceDiagram
    participant Application
    participant Agent
    Application->>Agent: RunAgentInput
    Agent->>Application: … events …
    Agent->>Application: RUN_FINISHED (outcome: interrupt)
    Note over Application: gathers the answer
    Application->>Agent: RunAgentInput (resume: answers)
    Agent->>Application: RUN_STARTED …
```

See [Interrupts and Resume](https://docs.ag-ui.com/spec/draft/basic/patterns/interrupt-resume.md).

## Adding patterns

All protocol features are built from these patterns. A protocol revision that
adds a pattern defines it on this page. Transports carry new patterns without
changes, because patterns are expressed entirely in terms of events and the
run input.


This documentation is built and hosted on [Mintlify](https://mintlify.com), a developer documentation platform.