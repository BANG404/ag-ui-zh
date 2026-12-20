# HttpAgent

> 通过 HTTP 连接远程 AI 智能体的智能体实现

# HttpAgent

`HttpAgent` 继承 `AbstractAgent`，通过 HTTP 连接远程 AI 智能体。它处理请求和响应周期，将 HTTP 事件流转换成标准的智能体与用户交互协议事件。

```typescript theme={null}
import { HttpAgent } from "@ag-ui/client"
```

## 配置

创建 HTTP 智能体时，需要提供 `HttpAgentConfig` 对象。

```typescript theme={null}
interface HttpAgentConfig extends AgentConfig {
  url: string // Endpoint URL for the agent service
  headers?: Record<string, string> // Optional HTTP headers
}
```

## 创建 HttpAgent

```typescript theme={null}
const agent = new HttpAgent({
  url: "https://api.example.com/v1/agent",
  headers: {
    Authorization: "Bearer your-api-key",
  },
})
```

## 方法

### runAgent()

通过向配置的端点发送 HTTP 请求来执行智能体。

```typescript theme={null}
runAgent(parameters?: RunAgentParameters, subscriber?: AgentSubscriber): Promise<RunAgentResult>
```

#### 参数

`parameters` 参数遵循标准 `RunAgentParameters` 接口。可选参数 `subscriber` 用于提供 [AgentSubscriber](https://docs.ag-ui.com/sdk/js/client/subscriber.md)，专门处理本次运行的事件。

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

### abortRun()

使用 AbortController 取消当前 HTTP 请求。

```typescript theme={null}
abortRun(): void
```

## 受保护的方法

### requestInit()

配置 HTTP 请求。重写此方法可自定义请求方式。

```typescript theme={null}
protected requestInit(input: RunAgentInput): RequestInit
```

默认实现

```typescript theme={null}
{
  method: "POST",
  headers: {
    ...this.headers,
    "Content-Type": "application/json",
    Accept: "text/event-stream",
  },
  body: JSON.stringify(input),
  signal: this.abortController.signal,
}
```

### run()

通过 HTTP 请求实现 `AbstractAgent` 中的抽象方法 `run()`。

```typescript theme={null}
run(input: RunAgentInput): RunAgent
```

## 属性

* `url`：智能体服务的端点 URL
* `headers`：请求中携带的 HTTP 标头
* `abortController`：用于取消请求的 AbortController 实例


本文档使用开发者文档平台 [Mintlify](https://mintlify.com) 构建和托管。