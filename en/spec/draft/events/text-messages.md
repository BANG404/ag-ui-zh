# Text Messages

> Streaming conversational text from the agent to the user — Draft

> [!WARNING]
>
> **Draft.** This is the working draft of the next AG-UI version (1.1). It can
> still change, and no SDK implements it yet. The current release is
> [1.0](https://docs.ag-ui.com/spec/1.0.md); see [Key Changes](https://docs.ag-ui.com/spec/draft/changelog.md) for what the
> draft changes.

Text messages are the conversation itself: the words a user reads. A producer
streams each message as it is generated, so a UI can render text as it arrives
rather than waiting for the message to finish.

## User Interaction Model

Text messages are typically rendered as a chat transcript, each message
appearing incrementally as its content streams. The protocol does not mandate
any particular presentation — a consumer MAY buffer a whole message before
showing it, or render token by token.

## Events

Text messages follow the [streaming pattern](https://docs.ag-ui.com/spec/draft/basic/patterns/streaming.md),
matched by `messageId`. The pattern's rules — open before content, close before
the run finishes, no reopening an open id — apply as written there.

### `TEXT_MESSAGE_START`

Opens a message.

```json theme={null}
{
  "type": "TEXT_MESSAGE_START",
  "messageId": "msg-1",
  "role": "assistant"
}
```

* `role` is OPTIONAL; an absent role means `assistant`. The values a role may
  take are the [schema](https://docs.ag-ui.com/spec/draft/schema.md#textmessagerole)'s business.
* `name` is OPTIONAL and labels the speaker within the role, for producers that
  distinguish several.

### `TEXT_MESSAGE_CONTENT`

Extends the open message. `delta` carries the next piece of the message's text;
deltas concatenate in arrival order.

```json theme={null}
{
  "type": "TEXT_MESSAGE_CONTENT",
  "messageId": "msg-1",
  "delta": "Hello, world."
}
```

### `TEXT_MESSAGE_END`

Closes the message. A closed message is closed, not sealed: a producer MAY
reopen the same `messageId` with a new `TEXT_MESSAGE_START`, and the message
continues, its further content appending to what was already there. A
reopening `TEXT_MESSAGE_START` MUST agree with the message it reopens — the
same owner, the same `role`, the same `name`; the message's established values
stand, and a consumer is not required to detect the disagreement. A later
[`MESSAGES_SNAPSHOT`](https://docs.ag-ui.com/spec/draft/events/state) MAY also restate the message
wholesale. What no event can do is change a closed message's content by any
other means.

> [!NOTE]
>
> Within a run, a reopening under a different owner is the attribution
> mismatch the [subagent rules](https://docs.ag-ui.com/spec/draft/events/subagents.md) already reject.
> Across runs the consumer's ownership tracking has reset, which is why
> detection of a cross-run mismatch is not required — the producer's
> obligation is the same either way.

### `TEXT_MESSAGE_CHUNK`

The compact spelling. A consumer MUST expand chunks into the three events above
as the [streaming pattern](https://docs.ag-ui.com/spec/draft/basic/patterns/streaming.md#the-chunked-form)
specifies, including the first-chunk requirements and the conflicting-repeat
rule.

## Message Flow

```mermaid theme={null}
sequenceDiagram
    participant Agent
    participant Client
    participant UI

    Agent->>Client: TEXT_MESSAGE_START (msg-1, assistant)
    Client->>UI: new message appears
    loop streaming
        Agent->>Client: TEXT_MESSAGE_CONTENT (delta)
        Client->>UI: text grows
    end
    Agent->>Client: TEXT_MESSAGE_END (msg-1)
    Client->>UI: message complete
```

## Data Types

The event shapes are defined by the [schema reference](https://docs.ag-ui.com/spec/draft/schema.md):
[`TextMessageStartEvent`](https://docs.ag-ui.com/spec/draft/schema#textmessagestartevent), [`TextMessageContentEvent`](https://docs.ag-ui.com/spec/draft/schema#textmessagecontentevent), [`TextMessageEndEvent`](https://docs.ag-ui.com/spec/draft/schema#textmessageendevent),
[`TextMessageChunkEvent`](https://docs.ag-ui.com/spec/draft/schema#textmessagechunkevent). The assembled message appears in conversation history
as an [`AssistantMessage`](https://docs.ag-ui.com/spec/draft/schema#assistantmessage), [`UserMessage`](https://docs.ag-ui.com/spec/draft/schema#usermessage), [`SystemMessage`](https://docs.ag-ui.com/spec/draft/schema#systemmessage) or [`DeveloperMessage`](https://docs.ag-ui.com/spec/draft/schema#developermessage)
according to its role.

Metadata on any of a message's events merges into the message under the
[metadata rules](https://docs.ag-ui.com/spec/draft/basic/metadata.md): key by key, last write
winning.

## Error Handling

A `TEXT_MESSAGE_CONTENT` or `TEXT_MESSAGE_END` for a `messageId` that is not
open, or a `TEXT_MESSAGE_START` for one that is, is a malformed sequence and
fatal to the run. A message left open when the run finishes is likewise a
violation. These are the [streaming pattern](https://docs.ag-ui.com/spec/draft/basic/patterns/streaming.md)'s
rules; nothing about text messages softens them.


This documentation is built and hosted on [Mintlify](https://mintlify.com), a developer documentation platform.