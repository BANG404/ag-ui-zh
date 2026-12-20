# 概览

> 智能体与用户交互协议 SDK 的核心概念

```bash theme={null}
pip install ag-ui-protocol
```

# ag\_ui.core

智能体与用户交互协议 SDK 采用事件驱动的流式架构和强类型数据结构。此包为连接智能体系统提供基础。

```python theme={null}
from ag_ui.core import ...
```

## 类型

以下核心数据结构构成系统的基础。

* [RunAgentInput](https://docs.ag-ui.com/sdk/python/core/types.md#runagentinput) — 运行智能体的输入参数
* [Message](https://docs.ag-ui.com/sdk/python/core/types.md#message-types) — 用户与助手的通信及工具使用
* [Context](https://docs.ag-ui.com/sdk/python/core/types.md#context) — 提供给智能体的上下文信息
* [Tool](https://docs.ag-ui.com/sdk/python/core/types.md#tool) — 定义智能体可调用的函数
* [State](https://docs.ag-ui.com/sdk/python/core/types.md#state) — 管理智能体状态

> [card] [类型参考](https://docs.ag-ui.com/sdk/python/core/types.md)
>
> ag_ui.core 包中所有类型的完整文档

## 事件

以下事件用于智能体与前端之间的通信。

* [生命周期事件](https://docs.ag-ui.com/sdk/python/core/events.md#lifecycle-events) — 跟踪运行和步骤
* [文本消息事件](https://docs.ag-ui.com/sdk/python/core/events.md#text-message-events) — 流式传输助手消息
* [工具调用事件](https://docs.ag-ui.com/sdk/python/core/events.md#tool-call-events) — 函数调用生命周期
* [状态管理事件](https://docs.ag-ui.com/sdk/python/core/events.md#state-management-events) — 智能体状态更新
* [特殊事件](https://docs.ag-ui.com/sdk/python/core/events.md#special-events) — 原始事件和自定义事件

> [card] [事件参考](https://docs.ag-ui.com/sdk/python/core/events.md)
>
> ag_ui.core 包中所有事件的完整文档


本文档使用开发者文档平台 [Mintlify](https://mintlify.com) 构建和托管。