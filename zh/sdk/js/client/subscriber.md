# AgentSubscriber

> 处理智能体生命周期和事件的事件驱动订阅系统

# AgentSubscriber

`AgentSubscriber` 接口提供完整的事件驱动系统，用于处理智能体执行期间的生命周期事件、消息更新和状态变更。你可以介入智能体运行的各个阶段，并修改其行为。

```typescript theme={null}
import { AgentSubscriber } from "@ag-ui/client"
```

## 概览

`AgentSubscriber` 定义一组可选的事件处理程序和生命周期钩子，以响应智能体执行的不同阶段。所有接口方法均为可选，只需实现必要的事件处理程序。

订阅者的所有方法均可同步或异步执行。如果返回 Promise，智能体会等它完成后再继续。

## 为智能体添加订阅者

有两种方式可以为智能体添加订阅者。

### 持久订阅

使用 `subscribe()` 方法添加跨多次智能体运行持续生效的订阅者。

```typescript theme={null}
const agent = new HttpAgent({ url: "https://api.example.com/agent" })

const subscriber: AgentSubscriber = {
  onTextMessageContentEvent: ({ textMessageBuffer }) => {
    console.log("Streaming text:", textMessageBuffer)
  },
}

// Add permanent subscriber
const subscription = agent.subscribe(subscriber)

// Later, remove the subscriber if needed
subscription.unsubscribe()
```

### 临时订阅

直接向 `runAgent()` 传入订阅者，仅使用一次。

```typescript theme={null}
const temporarySubscriber: AgentSubscriber = {
  onRunFinishedEvent: ({ result }) => {
    console.log("Run completed with result:", result)
  },
}

// Use subscriber for this run only
await agent.runAgent({ tools: [myTool] }, temporarySubscriber)
```

## 核心接口

### AgentSubscriber

主接口定义所有可用的事件处理程序和生命周期钩子。所有方法均可选，只需实现必要的事件处理程序。

### AgentStateMutation

事件处理程序可以返回 `AgentStateMutation` 对象来修改智能体状态并控制事件处理。

```typescript theme={null}
interface AgentStateMutation {
  messages?: Message[] // Update the message history
  state?: State // Update the agent state
  stopPropagation?: boolean // Prevent further subscribers from processing this event
}
```

订阅者返回变更时，各字段的作用如下。

* **messages**：替换当前消息历史
* **state**：替换智能体当前状态
* **stopPropagation**：若为 `true`，则阻止后续订阅者处理此事件（适用于覆盖默认行为）

### AgentSubscriberParams

传给大多数订阅者方法的通用参数如下。

```typescript theme={null}
interface AgentSubscriberParams {
  messages: Message[] // Current message history
  state: State // Current agent state
  agent: AbstractAgent // The agent instance
  input: RunAgentInput // The original input parameters
}
```

## 事件处理程序

### 生命周期事件

#### onRunInitialized()

首次初始化智能体运行时调用，发生在一切处理之前。

```typescript theme={null}
onRunInitialized?(params: AgentSubscriberParams): MaybePromise<Omit<AgentStateMutation, "stopPropagation"> | void>
```

#### onRunFailed()

智能体运行出错时调用。

```typescript theme={null}
onRunFailed?(params: { error: Error } & AgentSubscriberParams): MaybePromise<Omit<AgentStateMutation, "stopPropagation"> | void>
```

#### onRunFinalized()

智能体运行结束时调用，无论成功还是失败。

```typescript theme={null}
onRunFinalized?(params: AgentSubscriberParams): MaybePromise<Omit<AgentStateMutation, "stopPropagation"> | void>
```

### 事件处理程序

#### onEvent()

通用事件处理程序，接收智能体执行期间的所有事件。

```typescript theme={null}
onEvent?(params: { event: BaseEvent } & AgentSubscriberParams): MaybePromise<AgentStateMutation | void>
```

#### onRunStartedEvent()

智能体开始运行时触发。

```typescript theme={null}
onRunStartedEvent?(params: { event: RunStartedEvent } & AgentSubscriberParams): MaybePromise<AgentStateMutation | void>
```

#### onRunFinishedEvent()

智能体成功完成运行时调用。

```typescript theme={null}
onRunFinishedEvent?(params: { event: RunFinishedEvent; result?: any } & AgentSubscriberParams): MaybePromise<AgentStateMutation | void>
```

#### onRunErrorEvent()

智能体运行出错时触发。

```typescript theme={null}
onRunErrorEvent?(params: { event: RunErrorEvent } & AgentSubscriberParams): MaybePromise<AgentStateMutation | void>
```

#### onStepStartedEvent()

智能体运行中的某个步骤开始时调用。

```typescript theme={null}
onStepStartedEvent?(params: { event: StepStartedEvent } & AgentSubscriberParams): MaybePromise<AgentStateMutation | void>
```

#### onStepFinishedEvent()

智能体运行中的某个步骤完成时触发。

```typescript theme={null}
onStepFinishedEvent?(params: { event: StepFinishedEvent } & AgentSubscriberParams): MaybePromise<AgentStateMutation | void>
```

### 消息事件

#### onTextMessageStartEvent()

开始生成文本消息时触发。

```typescript theme={null}
onTextMessageStartEvent?(params: { event: TextMessageStartEvent } & AgentSubscriberParams): MaybePromise<AgentStateMutation | void>
```

#### onTextMessageContentEvent()

每生成一段文本内容便调用一次。

```typescript theme={null}
onTextMessageContentEvent?(params: { event: TextMessageContentEvent; textMessageBuffer: string } & AgentSubscriberParams): MaybePromise<AgentStateMutation | void>
```

#### onTextMessageEndEvent()

文本消息生成完毕时调用。

```typescript theme={null}
onTextMessageEndEvent?(params: { event: TextMessageEndEvent; textMessageBuffer: string } & AgentSubscriberParams): MaybePromise<AgentStateMutation | void>
```

### 工具调用事件

#### onToolCallStartEvent()

工具调用开始时触发。

```typescript theme={null}
onToolCallStartEvent?(params: { event: ToolCallStartEvent } & AgentSubscriberParams): MaybePromise<AgentStateMutation | void>
```

#### onToolCallArgsEvent()

解析工具调用参数时调用，同时提供原始和解析后的参数数据。

```typescript theme={null}
onToolCallArgsEvent?(params: { event: ToolCallArgsEvent; toolCallBuffer: string; toolCallName: string; partialToolCallArgs: Record<string, any> } & AgentSubscriberParams): MaybePromise<AgentStateMutation | void>
```

#### onToolCallEndEvent()

工具调用结束并获得最终参数时调用。

```typescript theme={null}
onToolCallEndEvent?(params: { event: ToolCallEndEvent; toolCallName: string; toolCallArgs: Record<string, any> } & AgentSubscriberParams): MaybePromise<AgentStateMutation | void>
```

#### onToolCallResultEvent()

收到工具调用结果时触发。

```typescript theme={null}
onToolCallResultEvent?(params: { event: ToolCallResultEvent } & AgentSubscriberParams): MaybePromise<AgentStateMutation | void>
```

### 状态事件

#### onStateSnapshotEvent()

提供完整状态快照时调用。

```typescript theme={null}
onStateSnapshotEvent?(params: { event: StateSnapshotEvent } & AgentSubscriberParams): MaybePromise<AgentStateMutation | void>
```

#### onStateDeltaEvent()

应用局部状态变更时触发。

```typescript theme={null}
onStateDeltaEvent?(params: { event: StateDeltaEvent } & AgentSubscriberParams): MaybePromise<AgentStateMutation | void>
```

#### onMessagesSnapshotEvent()

提供完整消息历史快照时调用。

```typescript theme={null}
onMessagesSnapshotEvent?(params: { event: MessagesSnapshotEvent } & AgentSubscriberParams): MaybePromise<AgentStateMutation | void>
```

#### onActivitySnapshotEvent()

收到活动快照时调用。处理程序接收原始事件以及已有的 `ActivityMessage`（若存在），方便在默认客户端逻辑运行前检查或替换它。

```typescript theme={null}
onActivitySnapshotEvent?(params: {
  event: ActivitySnapshotEvent
  activityMessage?: ActivityMessage
  existingMessage?: Message
} & AgentSubscriberParams): MaybePromise<AgentStateMutation | void>
```

#### onActivityDeltaEvent()

每次收到活动增量时触发。可在传入的 JSON Patch 操作更新会话记录之前，通过此钩子进行转换或防抖处理。

```typescript theme={null}
onActivityDeltaEvent?(params: {
  event: ActivityDeltaEvent
  activityMessage?: ActivityMessage
} & AgentSubscriberParams): MaybePromise<AgentStateMutation | void>
```

#### onRawEvent()

处理未经加工的原始事件。

```typescript theme={null}
onRawEvent?(params: { event: RawEvent } & AgentSubscriberParams): MaybePromise<AgentStateMutation | void>
```

#### onCustomEvent()

处理应用专属的自定义事件。

```typescript theme={null}
onCustomEvent?(params: { event: CustomEvent } & AgentSubscriberParams): MaybePromise<AgentStateMutation | void>
```

### 状态变更处理程序

#### onMessagesChanged()

智能体的消息历史更新时调用。

```typescript theme={null}
onMessagesChanged?(params: Omit<AgentSubscriberParams, "input"> & { input?: RunAgentInput }): MaybePromise<void>
```

#### onStateChanged()

智能体状态被修改时触发。

```typescript theme={null}
onStateChanged?(params: Omit<AgentSubscriberParams, "input"> & { input?: RunAgentInput }): MaybePromise<void>
```

#### onNewMessage()

会话新增消息时调用。

```typescript theme={null}
onNewMessage?(params: { message: Message } & Omit<AgentSubscriberParams, "input"> & { input?: RunAgentInput }): MaybePromise<void>
```

#### onNewToolCall()

消息新增工具调用时触发。

```typescript theme={null}
onNewToolCall?(params: { toolCall: ToolCall } & Omit<AgentSubscriberParams, "input"> & { input?: RunAgentInput }): MaybePromise<void>
```

### 消息与状态只读

请将处理程序收到的消息和状态以及 `agent.messages` 视为只读。修改前先复制相应的值。

* 未变化的消息在相邻两次更新中复用同一个对象，因此可以通过对象标识进行比较。原地修改消息也会改变之前所有持有它的更新。
* 发生变化的消息仍与归约器的工作副本共享未变化的嵌套值，例如元数据和多模态内容。原地修改这些值可能影响后续更新的内容。
* `agent.state` 和活动消息的 `content` 会在发出时复制，因此修改它们不会影响后续更新。但之前持有同一对象的更新仍能观察到修改。

## 异步支持

所有订阅者方法均支持同步和异步执行。

```typescript theme={null}
const subscriber: AgentSubscriber = {
  // Synchronous handler
  onTextMessageContentEvent: ({ textMessageBuffer }) => {
    updateUI(textMessageBuffer)
  },

  // Asynchronous handler
  onStateChanged: async ({ state }) => {
    await saveStateToDatabase(state)
  },

  // Async handler with mutation
  onRunInitialized: async ({ messages, state }) => {
    const enrichedState = await loadUserPreferences()
    return {
      state: { ...state, ...enrichedState },
    }
  },
}
```

## 多个订阅者

智能体可以有多个订阅者，它们按添加顺序依次处理。

```typescript theme={null}
// First subscriber modifies state
const stateEnricher: AgentSubscriber = {
  onRunInitialized: ({ state }) => ({
    state: { ...state, timestamp: new Date().toISOString() },
  }),
}

// Second subscriber sees the modified state
const logger: AgentSubscriber = {
  onRunInitialized: ({ state }) => {
    console.log("State after enrichment:", state)
  },
}

agent.subscribe(stateEnricher)
agent.subscribe(logger)
```

## 与智能体集成

基本使用模式

```typescript theme={null}
const agent = new HttpAgent({ url: "https://api.example.com/agent" })

// Add persistent subscriber
agent.subscribe({
  onTextMessageContentEvent: ({ textMessageBuffer }) => {
    updateStreamingUI(textMessageBuffer)
  },
  onRunFinishedEvent: ({ result }) => {
    displayFinalResult(result)
  },
})

// Run agent (subscriber will be called automatically)
const result = await agent.runAgent({
  tools: [myTool],
})
```


本文档使用开发者文档平台 [Mintlify](https://mintlify.com) 构建和托管。