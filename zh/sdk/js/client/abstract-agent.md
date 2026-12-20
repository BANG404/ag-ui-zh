# AbstractAgent

> 具备核心事件处理能力的智能体基类实现

# AbstractAgent

`AbstractAgent` 类是智能体与用户交互协议中所有智能体实现的基础，负责核心事件流处理、状态管理和消息历史。

```typescript theme={null}
import { AbstractAgent } from "@ag-ui/client"
```

## 配置

默认情况下，所有智能体都可通过向构造函数传入可选的 `AgentConfig` 对象来配置。

```typescript theme={null}
interface AgentConfig {
  agentId?: string // The identifier of the agent
  description?: string // A description of the agent, used by the LLM
  threadId?: string // The conversation thread identifier
  initialMessages?: Message[] // An array of initial messages
  initialState?: State // The initial state of the agent
  maxEnforcedEntries?: number // Entry limit per incoming event, and per outgoing input for HttpAgent (default 1,000,000; Infinity disables)
}
```

### 在子类中添加配置选项

若要增加配置选项，建议扩展 `AgentConfig` 接口，并像下面这样在子类中使用扩展后的配置调用父类构造函数。

```typescript theme={null}
interface MyAgentConfig extends AgentConfig {
  myConfigOption: string
}

class MyAgent extends AbstractAgent {
  private myConfigOption: string

  constructor(config: MyAgentConfig) {
    super(config)
    this.myConfigOption = config.myConfigOption
  }
}
```

## 核心方法

### runAgent()

执行智能体并处理结果的主要方法。

```typescript theme={null}
runAgent(parameters?: RunAgentParameters, subscriber?: AgentSubscriber): Promise<RunAgentResult>
```

#### 参数

```typescript theme={null}
interface RunAgentParameters {
  runId?: string // Unique ID for this execution run
  tools?: Tool[] // Available tools for the agent
  context?: Context[] // Contextual information
  forwardedProps?: Record<string, any> // Additional properties to forward
}
```

可选参数 `subscriber` 用于提供一个 [AgentSubscriber](https://docs.ag-ui.com/sdk/js/client/subscriber.md)，专门处理本次运行的事件。

#### 返回值

```typescript theme={null}
interface RunAgentResult {
  result: any // The final result returned by the agent
  newMessages: Message[] // New messages added during this run
}
```

### subscribe()

添加一个 [AgentSubscriber](https://docs.ag-ui.com/sdk/js/client/subscriber.md)，跨多次智能体运行处理事件。

```typescript theme={null}
subscribe(subscriber: AgentSubscriber): { unsubscribe: () => void }
```

返回一个包含 `unsubscribe()` 方法的对象，不再需要订阅者时调用该方法即可移除。

### use()

向智能体的事件处理管道添加中间件。

```typescript theme={null}
use(...middlewares: (Middleware | MiddlewareFunction)[]): this
```

中间件有两种形式。

* **函数中间件**：转换事件流的简单函数
* **类中间件**：用于有状态操作的 `Middleware` 类实例

```typescript theme={null}
// Function middleware
agent.use((input, next) => {
  console.log("Processing:", input.runId);
  return next.run(input);
});

// Class middleware
agent.use(new FilterToolCallsMiddleware({
  allowedToolCalls: ["search"]
}));

// Chain multiple middleware
agent.use(loggingMiddleware, authMiddleware, filterMiddleware);
```

中间件按添加顺序执行，每个中间件包装下一个。`runAgent()` 会应用中间件，而 `connectAgent()` 当前直接调用 `connect()`。详见[中间件文档](https://docs.ag-ui.com/sdk/js/client/middleware.md)。

### getCapabilities()

返回智能体当前的能力。子类可选择实现该方法来声明支持的功能。未实现时返回 `undefined`。

```typescript theme={null}
getCapabilities?(): Promise<AgentCapabilities>
```

完整的 `AgentCapabilities` 类型定义和使用模式见[能力](https://docs.ag-ui.com/concepts/capabilities.md)。

### abortRun()

取消智能体当前的执行。

```typescript theme={null}
abortRun(): void
```

### clone()

创建智能体实例的深拷贝。

```typescript theme={null}
clone(): AbstractAgent
```

### connectAgent()

与实现了 `connect()` 方法的智能体建立持久连接。

```typescript theme={null}
connectAgent(parameters?: RunAgentParameters, subscriber?: AgentSubscriber): Promise<RunAgentResult>
```

与 `runAgent()` 类似，但内部使用 `connect()` 方法。智能体必须实现 `connect()`，或由 [CopilotKit](https://copilotkit.ai) 等框架提供此功能。

## 可观察属性

### events\$

包含智能体执行期间发出的所有事件的可观察流。

```typescript theme={null}
events$: Observable<BaseEvent>
```

该属性可直接访问智能体事件流。事件通过 `ReplaySubject` 保存，后加入的订阅者也能收到所有历史事件。

## 属性

* `agentId`：智能体实例的唯一标识符
* `description`：便于阅读的描述
* `threadId`：会话线程标识符
* `messages`：会话消息数组
* `state`：智能体当前的状态对象
* `events$`：智能体执行期间发出的所有 `BaseEvent` 对象构成的可观察流（向后加入的订阅者重放）

## 受保护的方法

以下方法供子类实现或扩展。

### run()

执行智能体，返回可观察事件流。

```typescript theme={null}
protected abstract run(input: RunAgentInput): RunAgent
```

### connect()

建立持久连接，返回可观察事件流。

```typescript theme={null}
protected connect(input: RunAgentInput): RunAgent
```

重写此方法即可实现持久连接。默认实现抛出 `ConnectNotImplementedError`。

### apply()

处理运行产生的事件并更新智能体状态。

```typescript theme={null}
protected apply(input: RunAgentInput): ApplyEvents
```

### prepareRunAgentInput()

准备智能体执行所需的输入参数。

```typescript theme={null}
protected prepareRunAgentInput(parameters?: RunAgentParameters): RunAgentInput
```

### onError() 和 onFinalize()

用于错误处理和清理操作的生命周期钩子。

```typescript theme={null}
protected onError(error: Error): void
protected onFinalize(): void
```


本文档使用开发者文档平台 [Mintlify](https://mintlify.com) 构建和托管。