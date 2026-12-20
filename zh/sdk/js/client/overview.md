# 概览

> 客户端包概览

# @ag-ui/client

智能体与用户交互协议客户端 SDK 为 AI 系统提供连接智能体的多种方式。此包以核心类型和事件为基础，支持灵活连接智能体实现。

```bash theme={null}
npm install @ag-ui/client
```

## AbstractAgent

`AbstractAgent` 是实现自定义智能体连接的基类。扩展此类并实现 `run()`，即可将自己的服务或智能体实现接入 AG-UI。

* [配置](https://docs.ag-ui.com/sdk/js/client/abstract-agent.md#configuration) — 设置智能体 ID、消息和状态
* [核心方法](https://docs.ag-ui.com/sdk/js/client/abstract-agent.md#core-methods) — 运行、中止和克隆
* [受保护的方法](https://docs.ag-ui.com/sdk/js/client/abstract-agent.md#protected-methods) — 供自定义实现扩展的钩子
* [属性](https://docs.ag-ui.com/sdk/js/client/abstract-agent.md#properties) — 跟踪状态和消息

> [card] [AbstractAgent 参考](https://docs.ag-ui.com/sdk/js/client/abstract-agent.md)
>
> 创建自定义智能体连接的基类

## HttpAgent

通过 HTTP 连接智能体的具体实现。

* [配置](https://docs.ag-ui.com/sdk/js/client/http-agent.md#configuration) — 设置 URL 和标头
* [方法](https://docs.ag-ui.com/sdk/js/client/http-agent.md#methods) — HTTP 专用的执行与取消操作
* [受保护的方法](https://docs.ag-ui.com/sdk/js/client/http-agent.md#protected-methods) — 可自定义的 HTTP 请求处理
* [属性](https://docs.ag-ui.com/sdk/js/client/http-agent.md#properties) — 连接管理

> [card] [HttpAgent 参考](https://docs.ag-ui.com/sdk/js/client/http-agent.md)
>
> 即用型智能体 HTTP 连接实现，采用高效的
> 事件编码格式

## 中间件

通过灵活的中间件系统转换和拦截流经智能体的事件流。

* [函数中间件](https://docs.ag-ui.com/sdk/js/client/middleware.md#function-based-middleware) — 使用普通函数完成简单转换
* [类中间件](https://docs.ag-ui.com/sdk/js/client/middleware.md#class-based-middleware) — 可配置的有状态中间件
* [内置中间件](https://docs.ag-ui.com/sdk/js/client/middleware.md#built-in-middleware) — FilterToolCallsMiddleware 等
* [中间件模式](https://docs.ag-ui.com/sdk/js/client/middleware.md#middleware-patterns) — 常见用例和示例

> [card] [中间件参考](https://docs.ag-ui.com/sdk/js/client/middleware.md)
>
> 灵活转换和过滤 AG-UI 智能体的事件流

## AgentSubscriber

事件驱动的订阅系统可处理智能体执行期间的生命周期事件和状态变更。

* [事件处理程序](https://docs.ag-ui.com/sdk/js/client/subscriber.md#event-handlers) — 生命周期、消息、工具调用和状态事件
* [状态管理](https://docs.ag-ui.com/sdk/js/client/subscriber.md#state-management) — 控制变更和处理传播
* [使用示例](https://docs.ag-ui.com/sdk/js/client/subscriber.md#usage-examples) — 日志、持久化和错误处理模式
* [集成](https://docs.ag-ui.com/sdk/js/client/subscriber.md#integration-with-agents) — 为智能体注册和使用订阅者

> [card] [AgentSubscriber 参考](https://docs.ag-ui.com/sdk/js/client/subscriber.md)
>
> 支持响应式智能体交互和中间件式功能的
> 完整事件系统


本文档使用开发者文档平台 [Mintlify](https://mintlify.com) 构建和托管。