# 中间件

> 转换和过滤 AG-UI 智能体的事件流

# 中间件

`@ag-ui/client` 的中间件系统可以转换、过滤和增强流经智能体的事件流。中间件可拦截和修改事件、添加日志、实现身份验证、过滤工具调用等。

```typescript theme={null}
import {
  AbstractAgent,
  BaseEvent,
  EventType,
  FilterToolCallsMiddleware,
  Message,
  Middleware,
  MiddlewareFunction,
  RunAgentInput
} from "@ag-ui/client"
import { Observable } from "rxjs"
```

以下示例假定已导入相关 RxJS 运算符和工具函数（`map`、`tap`、`filter`、`finalize`、`catchError`、`switchMap`、`timer`、`of` 等）。

## 类型

### MiddlewareFunction

用于转换事件流的函数。

```typescript theme={null}
type MiddlewareFunction = (
  input: RunAgentInput,
  next: AbstractAgent
) => Observable<BaseEvent>
```

函数中间件原样接收下一个中间件或智能体发出的事件。

### 中间件

创建中间件的抽象基类。

```typescript theme={null}
interface EventWithState {
  event: BaseEvent
  messages: Message[]
  state: unknown
}

abstract class Middleware {
  abstract run(
    input: RunAgentInput,
    next: AbstractAgent
  ): Observable<BaseEvent>

  protected runNext(
    input: RunAgentInput,
    next: AbstractAgent
  ): Observable<BaseEvent>

  protected runNextWithState(
    input: RunAgentInput,
    next: AbstractAgent
  ): Observable<EventWithState>
}
```

* `runNext()` 执行 `next.run(...)`，将分块事件规范化为完整的 `TEXT_MESSAGE_*` / `TOOL_CALL_*` 序列。
* `runNextWithState()` 除了执行相同操作，还会在每个事件应用后提供累积的 `messages` 和 `state`。

## 函数式中间件

使用函数是创建中间件最简单的方式。函数中间件尤其适合无状态转换。

### 基础示例

```typescript theme={null}
const loggingMiddleware: MiddlewareFunction = (input, next) => {
  console.log(`[${new Date().toISOString()}] Starting run ${input.runId}`)

  return next.run(input).pipe(
    tap(event => console.log(`Event: ${event.type}`)),
    finalize(() => console.log(`Run ${input.runId} completed`))
  )
}

agent.use(loggingMiddleware)
```

### 转换事件

```typescript theme={null}
const timestampMiddleware: MiddlewareFunction = (input, next) => {
  return next.run(input).pipe(
    map(event => {
      if (event.type === EventType.RUN_STARTED) {
        return {
          ...event,
          timestamp: Date.now()
        }
      }
      return event
    })
  )
}
```

### 错误处理

```typescript theme={null}
const errorMiddleware: MiddlewareFunction = (input, next) => {
  return next.run(input).pipe(
    catchError(error => {
      console.error("Agent error:", error)

      // Return error event
      return of({
        type: EventType.RUN_ERROR,
        message: error.message
      } as BaseEvent)
    })
  )
}
```

## 基于类的中间件

需要有状态操作或复杂逻辑时，请扩展 `Middleware` 类。

### 基础实现

```typescript theme={null}
class CounterMiddleware extends Middleware {
  private totalEvents = 0

  run(input: RunAgentInput, next: AbstractAgent): Observable<BaseEvent> {
    let runEvents = 0

    return this.runNext(input, next).pipe(
      tap(() => {
        runEvents++
        this.totalEvents++
      }),
      finalize(() => {
        console.log(`Run events: ${runEvents}, Total: ${this.totalEvents}`)
      })
    )
  }
}

agent.use(new CounterMiddleware())
```

### 基于配置的中间件

```typescript theme={null}
class AuthMiddleware extends Middleware {
  constructor(
    private apiKey: string,
    private headerName: string = "Authorization"
  ) {
    super()
  }

  run(input: RunAgentInput, next: AbstractAgent): Observable<BaseEvent> {
    // Attach auth data in forwardedProps for downstream transport/agent logic
    const authenticatedInput: RunAgentInput = {
      ...input,
      forwardedProps: {
        ...input.forwardedProps,
        auth: {
          headerName: this.headerName,
          value: `Bearer ${this.apiKey}`
        }
      }
    }

    return this.runNext(authenticatedInput, next)
  }
}

const apiKey = process.env.API_KEY ?? ""
agent.use(new AuthMiddleware(apiKey))
```

## 累积器辅助方法（类中间件）

类中间件可以通过 `Middleware` 的辅助方法处理规范化事件和累积状态。

### `runNext()`

`runNext()` 将执行传给下一层，并将分块事件规范化为完整的 `TEXT_MESSAGE_*` 和 `TOOL_CALL_*` 事件。

### `runNextWithState()`

`runNextWithState()` 返回 `{ event, messages, state }`，其中 `messages` 和 `state` 是应用每个事件后的累积值。

```typescript theme={null}
class MetricsWithStateMiddleware extends Middleware {
  run(input: RunAgentInput, next: AbstractAgent): Observable<BaseEvent> {
    return this.runNextWithState(input, next).pipe(
      tap(({ event, messages, state }) => {
        if (event.type === EventType.RUN_FINISHED) {
          const stateKeyCount =
            state && typeof state === "object" ? Object.keys(state).length : 0

          console.log("Assistant messages:", messages.filter(m => m.role === "assistant").length)
          console.log("Final state keys:", stateKeyCount)
        }
      }),
      map(({ event }) => event)
    )
  }
}
```

## 内置中间件

### FilterToolCallsMiddleware

按允许或禁止列表过滤工具调用。

`FilterToolCallsMiddleware` 过滤已发出的 `TOOL_CALL_*` 事件，包括被拦截调用的参数和结果。它无法阻止上游模型或运行时执行工具。

```typescript theme={null}
import { FilterToolCallsMiddleware } from "@ag-ui/client"
```

#### 配置

```typescript theme={null}
type FilterToolCallsConfig =
  | { allowedToolCalls: string[]; disallowedToolCalls?: never }
  | { disallowedToolCalls: string[]; allowedToolCalls?: never }
```

#### 允许指定工具

```typescript theme={null}
const allowFilter = new FilterToolCallsMiddleware({
  allowedToolCalls: ["search", "calculate", "summarize"]
})

agent.use(allowFilter)
```

#### 拦截指定工具

```typescript theme={null}
const blockFilter = new FilterToolCallsMiddleware({
  disallowedToolCalls: ["deleteFile", "sendEmail"]
})

agent.use(blockFilter)
```

`allowedToolCalls` 和 `disallowedToolCalls` 必须且只能指定一个。同时提供或都未提供时，构造函数会抛出异常。

## 中间件模式

### 计时中间件

```typescript theme={null}
const timingMiddleware: MiddlewareFunction = (input, next) => {
  const startTime = performance.now()

  return next.run(input).pipe(
    finalize(() => {
      const duration = performance.now() - startTime
      console.log(`Execution time: ${duration.toFixed(2)}ms`)
    })
  )
}
```

### 限流

```typescript theme={null}
class RateLimitMiddleware extends Middleware {
  private lastCall = 0

  constructor(private minInterval: number) {
    super()
  }

  run(input: RunAgentInput, next: AbstractAgent): Observable<BaseEvent> {
    const now = Date.now()
    const elapsed = now - this.lastCall

    if (elapsed < this.minInterval) {
      // Delay the execution
      return timer(this.minInterval - elapsed).pipe(
        switchMap(() => {
          this.lastCall = Date.now()
          return this.runNext(input, next)
        })
      )
    }

    this.lastCall = now
    return this.runNext(input, next)
  }
}

// Limit to one request per second
agent.use(new RateLimitMiddleware(1000))
```

其他常见模式包括重试逻辑和响应缓存。

## 串联中间件

可以组合多个中间件，构建复杂的处理管道。

```typescript theme={null}
const logger = loggingMiddleware
const auth = new AuthMiddleware(apiKey)
const filter = new FilterToolCallsMiddleware({ allowedToolCalls: ["search"] })

agent.use(logger, auth, filter)

// Execution flow:
// logger → auth → filter → agent → filter → auth → logger
```

## 进阶用法

### 条件中间件

```typescript theme={null}
const debugMiddleware: MiddlewareFunction = (input, next) => {
  const isDebug = input.forwardedProps?.debug === true

  if (!isDebug) {
    return next.run(input)
  }

  return next.run(input).pipe(
    tap(event => {
      console.debug("[DEBUG]", JSON.stringify(event, null, 2))
    })
  )
}
```

## 生命周期说明

通过 `agent.use(...)` 添加的中间件会在 `runAgent()`（以及旧版桥接路径）中执行。`connectAgent()` 目前直接调用 `connect()`，不执行中间件。

## 最佳实践

1. **单一职责**：每个中间件只关注一项任务
2. **错误处理**：妥善处理错误，并考虑恢复策略
3. **性能**：高吞吐量场景下注意处理开销
4. **状态管理**：需要状态时使用类中间件
5. **测试**：为每个中间件单独编写单元测试
6. **文档**：记录中间件的行为和副作用

## TypeScript 支持

中间件系统具有完整的类型定义，便于 IDE 提供支持。

```typescript theme={null}
import {
  AbstractAgent,
  BaseEvent,
  MiddlewareFunction,
  RunAgentInput
} from "@ag-ui/client"
import { Observable } from "rxjs"

// Type-safe middleware function
const typedMiddleware: MiddlewareFunction = (
  input: RunAgentInput,
  next: AbstractAgent
): Observable<BaseEvent> => {
  return next.run(input)
}
```


本文档使用开发者文档平台 [Mintlify](https://mintlify.com) 构建和托管。