# Overview

> Client package overview

# @ag-ui/client

The Agent User Interaction Protocol Client SDK provides agent connectivity
options for AI systems. This package builds on the core types and events to
deliver flexible connection methods to agent implementations.

```bash theme={null}
npm install @ag-ui/client
```

## AbstractAgent

`AbstractAgent` is the base agent class for implementing custom agent
connectivity. Extending this class and implementing `run()` lets you bridge your
own service or agent implementation to AG-UI.

* [Configuration](https://docs.ag-ui.com/sdk/js/client/abstract-agent.md#configuration) - Setup with
  agent ID, messages, and state
* [Core Methods](https://docs.ag-ui.com/sdk/js/client/abstract-agent.md#core-methods) - Run, abort, and
  clone functionality
* [Protected Methods](https://docs.ag-ui.com/sdk/js/client/abstract-agent.md#protected-methods) -
  Extensible hooks for custom implementations
* [Properties](https://docs.ag-ui.com/sdk/js/client/abstract-agent.md#properties) - State and message
  tracking

> [card] [AbstractAgent Reference](https://docs.ag-ui.com/sdk/js/client/abstract-agent.md)
>
> Base class for creating custom agent connections

## HttpAgent

Concrete implementation for HTTP-based agent connectivity:

* [Configuration](https://docs.ag-ui.com/sdk/js/client/http-agent.md#configuration) - URL and header
  setup
* [Methods](https://docs.ag-ui.com/sdk/js/client/http-agent.md#methods) - HTTP-specific execution and
  cancellation
* [Protected Methods](https://docs.ag-ui.com/sdk/js/client/http-agent.md#protected-methods) -
  Customizable HTTP request handling
* [Properties](https://docs.ag-ui.com/sdk/js/client/http-agent.md#properties) - Connection management

> [card] [HttpAgent Reference](https://docs.ag-ui.com/sdk/js/client/http-agent.md)
>
> Ready-to-use HTTP implementation for agent connectivity, using a highly
> efficient event encoding format

## Middleware

Transform and intercept event streams flowing through agents with a flexible
middleware system:

* [Function Middleware](https://docs.ag-ui.com/sdk/js/client/middleware.md#function-based-middleware) - Simple
  transformations with plain functions
* [Class Middleware](https://docs.ag-ui.com/sdk/js/client/middleware.md#class-based-middleware) - Stateful
  middleware with configuration
* [Built-in Middleware](https://docs.ag-ui.com/sdk/js/client/middleware.md#built-in-middleware) -
  FilterToolCallsMiddleware and more
* [Middleware Patterns](https://docs.ag-ui.com/sdk/js/client/middleware.md#middleware-patterns) - Common
  use cases and examples

> [card] [Middleware Reference](https://docs.ag-ui.com/sdk/js/client/middleware.md)
>
> Powerful event stream transformation and filtering for AG-UI agents

## AgentSubscriber

Event-driven subscriber system for handling agent lifecycle events and state
mutations during agent execution:

* [Event Handlers](https://docs.ag-ui.com/sdk/js/client/subscriber.md#event-handlers) - Lifecycle,
  message, tool call, and state events
* [State Management](https://docs.ag-ui.com/sdk/js/client/subscriber.md#state-management) - Mutation
  control and propagation handling
* [Usage Examples](https://docs.ag-ui.com/sdk/js/client/subscriber.md#usage-examples) - Logging,
  persistence, and error handling patterns
* [Integration](https://docs.ag-ui.com/sdk/js/client/subscriber.md#integration-with-agents) - Registering
  and using subscribers with agents

> [card] [AgentSubscriber Reference](https://docs.ag-ui.com/sdk/js/client/subscriber.md)
>
> Comprehensive event system for reactive agent interaction and middleware-style
> functionality


This documentation is built and hosted on [Mintlify](https://mintlify.com), a developer documentation platform.