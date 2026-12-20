# Overview

> Core concepts in the Agent User Interaction Protocol SDK

```bash theme={null}
pip install ag-ui-protocol
```

# ag\_ui.core

The Agent User Interaction Protocol SDK uses a streaming event-based
architecture with strongly typed data structures. This package provides the
foundation for connecting to agent systems.

```python theme={null}
from ag_ui.core import ...
```

## Types

Core data structures that represent the building blocks of the system:

* [RunAgentInput](https://docs.ag-ui.com/sdk/python/core/types.md#runagentinput) - Input parameters for
  running agents
* [Message](https://docs.ag-ui.com/sdk/python/core/types.md#message-types) - User assistant communication
  and tool usage
* [Context](https://docs.ag-ui.com/sdk/python/core/types.md#context) - Contextual information provided to
  agents
* [Tool](https://docs.ag-ui.com/sdk/python/core/types.md#tool) - Defines functions that agents can call
* [State](https://docs.ag-ui.com/sdk/python/core/types.md#state) - Agent state management

> [card] [Types Reference](https://docs.ag-ui.com/sdk/python/core/types.md)
>
> Complete documentation of all types in the ag\_ui.core package

## Events

Events that power communication between agents and frontends:

* [Lifecycle Events](https://docs.ag-ui.com/sdk/python/core/events.md#lifecycle-events) - Run and step
  tracking
* [Text Message Events](https://docs.ag-ui.com/sdk/python/core/events.md#text-message-events) - Assistant
  message streaming
* [Tool Call Events](https://docs.ag-ui.com/sdk/python/core/events.md#tool-call-events) - Function call
  lifecycle
* [State Management Events](https://docs.ag-ui.com/sdk/python/core/events.md#state-management-events) -
  Agent state updates
* [Special Events](https://docs.ag-ui.com/sdk/python/core/events.md#special-events) - Raw and custom
  events

> [card] [Events Reference](https://docs.ag-ui.com/sdk/python/core/events.md)
>
> Complete documentation of all events in the ag\_ui.core package


This documentation is built and hosted on [Mintlify](https://mintlify.com), a developer documentation platform.