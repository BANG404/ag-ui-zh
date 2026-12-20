# 中间件

> 转换和拦截 AG-UI 智能体中的事件

# 中间件

AG-UI 的中间件可以转换、过滤和扩充流经智能体的事件流。无需修改智能体的核心逻辑，即可为各环节引入日志、身份验证、限流和事件过滤等通用功能。

以下示例假定已导入相关的 RxJS 操作符和工具函数（`map`、`tap`、`catchError`、`switchMap`、`timer` 等）。

## 什么是中间件？

中间件位于智能体执行逻辑与事件消费方之间，可实现以下功能。

1. **转换事件**。在事件流经处理管道时修改或增强事件
2. **过滤事件**。有选择地放行或拦截某些事件
3. **添加元数据**。注入额外的上下文或跟踪信息
4. **处理错误**。实现自定义错误恢复策略
5. **监控执行**。添加日志、指标或调试功能

## 中间件的工作原理

多个中间件依次嵌套成链，每个中间件包装下一个，形成多层功能。智能体运行时，事件流会依次经过各个中间件。

```typescript theme={null}
import { AbstractAgent } from "@ag-ui/client"

const agent = new MyAgent()

// Middleware chain: logging -> auth -> filter -> agent
agent.use(loggingMiddleware, authMiddleware, filterMiddleware)

// When agent runs, events flow through all middleware
await agent.runAgent()
```

通过 `agent.use(...)` 添加的中间件在 `runAgent()` 中生效。`connectAgent()` 当前直接调用 `connect()`，不执行中间件。

## 函数式中间件

对于简单的转换，可使用函数式中间件。这是添加中间件最简洁的方式。

```typescript theme={null}
import { MiddlewareFunction } from "@ag-ui/client"
import { EventType } from "@ag-ui/core"

const prefixMiddleware: MiddlewareFunction = (input, next) => {
  return next.run(input).pipe(
    map(event => {
      if (
        event.type === EventType.TEXT_MESSAGE_CHUNK ||
        event.type === EventType.TEXT_MESSAGE_CONTENT
      ) {
        return {
          ...event,
          delta: `[AI]: ${event.delta}`
        }
      }
      return event
    })
  )
}

agent.use(prefixMiddleware)
```

## 基于类的中间件

对于需要维护状态或配置的复杂场景，可使用基于类的中间件。

```typescript theme={null}
import { Middleware } from "@ag-ui/client"
import { Observable } from "rxjs"
import { tap } from "rxjs/operators"

class MetricsMiddleware extends Middleware {
  private eventCount = 0

  constructor(private metricsService: MetricsService) {
    super()
  }

  run(input: RunAgentInput, next: AbstractAgent): Observable<BaseEvent> {
    const startTime = Date.now()

    return this.runNext(input, next).pipe(
      tap(event => {
        this.eventCount++
        this.metricsService.recordEvent(event.type)
      }),
      finalize(() => {
        const duration = Date.now() - startTime
        this.metricsService.recordDuration(duration)
        this.metricsService.recordEventCount(this.eventCount)
      })
    )
  }
}

agent.use(new MetricsMiddleware(metricsService))
```

编写中间件类时，优先使用以下辅助方法。

* `runNext(input, next)` 将片段事件规范化为完整的 `TEXT_MESSAGE_*` 或 `TOOL_CALL_*` 序列。
* `runNextWithState(input, next)` 还会在每个事件之后提供累积的 `messages` 和 `state`。

## 内置中间件

AG-UI 为常见场景提供多种内置中间件。

### FilterToolCallsMiddleware

根据允许列表或禁止列表过滤工具调用。

```typescript theme={null}
import { FilterToolCallsMiddleware } from "@ag-ui/client"

// Only allow specific tools
const allowedFilter = new FilterToolCallsMiddleware({
  allowedToolCalls: ["search", "calculate"]
})

// Or block specific tools
const blockedFilter = new FilterToolCallsMiddleware({
  disallowedToolCalls: ["delete", "modify"]
})

agent.use(allowedFilter)
```

`FilterToolCallsMiddleware` 过滤已发出的 `TOOL_CALL_*` 事件，无法阻止上游模型或运行时执行工具。

## 中间件模式

常见模式包括日志记录、通过 `forwardedProps` 进行身份验证，以及限流。具体实现见 [JS 中间件参考](https://docs.ag-ui.com/sdk/js/client/middleware.md)。

## 组合中间件

组合多个中间件即可构建复杂的处理管道。

```typescript theme={null}
const logMiddleware: MiddlewareFunction = (input, next) => next.run(input)
const metricsMiddleware = new MetricsMiddleware(metricsService)
const filterMiddleware = new FilterToolCallsMiddleware({ allowedToolCalls: ["search"] })

agent.use(logMiddleware, metricsMiddleware, filterMiddleware)
```

## 执行顺序

中间件按添加顺序执行，每个中间件包装下一个。

1. 第一个中间件接收原始输入
2. 将输入传给下一个中间件之前，可以先做修改
3. 每个中间件处理链中下一个中间件返回的事件
4. 最后一个中间件调用实际的智能体

```typescript theme={null}
agent.use(middleware1, middleware2, middleware3)

// Execution flow:
// → middleware1
//   → middleware2
//     → middleware3
//       → agent.run()
//     ← events flow back through middleware3
//   ← events flow back through middleware2
// ← events flow back through middleware1
```

## `RUN_STARTED` 上的协议版本

每次运行的 `RUN_STARTED.protocolVersion` 声明本次事件流使用的协议版本，与转发者无关，详见[版本管理](https://docs.ag-ui.com/spec/1.0/basic/versioning.md#version-negotiation)。中间件的处理规则取决于谁生成了这次运行。

* **转发运行。** 当 `RUN_STARTED` 来自链中的下一个智能体时，应原样传递其 `protocolVersion`，不得添加、覆盖或删除。如果下游智能体早于这一字段出现，保持缺省才符合实际。
* **自行生成运行。** 若中间件自行响应请求并发出自己的 `RUN_STARTED`，未运行下游智能体，则中间件就是生产方。请使用 SDK 的 `PROTOCOL_VERSION` 常量声明构建时采用的版本，不要照搬客户端的 `RunAgentInput.protocolVersion`，也不要省略该字段。
* **转换运行。** 如果中间件将事件流改写为其他协议版本，就声明它实际输出的版本。

与其他生产方一样，自行生成运行时使用输入的 `threadId` 和 `runId`。

```typescript theme={null}
import { EventType, PROTOCOL_VERSION, type RunStartedEvent } from "@ag-ui/client"

const runStarted: RunStartedEvent = {
  type: EventType.RUN_STARTED,
  threadId: input.threadId,
  runId: input.runId,
  protocolVersion: PROTOCOL_VERSION,
}
```

## 最佳实践

1. **职责单一**。每个中间件只负责一件事
2. **妥善处理错误**。使用 RxJS 错误处理操作符
3. **避免阻塞**。I/O 操作采用异步模式
4. **记录副作用**。明确说明中间件是否修改状态
5. **独立测试**。为每个中间件编写单元测试
6. **关注性能**。留意处理事件流产生的开销

## 高级用法

### 条件中间件

根据运行时条件应用中间件。

```typescript theme={null}
const conditionalMiddleware: MiddlewareFunction = (input, next) => {
  if (input.forwardedProps?.debug === true) {
    // Apply debug logging
    return next.run(input).pipe(
      tap(event => console.debug(event))
    )
  }
  return next.run(input)
}
```

有关事件转换和流控制的其他用法，请参阅 [JS 中间件参考](https://docs.ag-ui.com/sdk/js/client/middleware.md)。

## 小结

中间件可以灵活扩展 AG-UI 智能体，且无需修改核心逻辑。无论是简单的事件转换还是复杂的有状态处理，中间件系统都提供了构建可靠、易维护的智能体应用所需的工具。


本文档使用开发者文档平台 [Mintlify](https://mintlify.com) 构建并托管。