# 概览

> AG-UI .NET SDK 的协议类型

# AGUI.Abstractions

`AGUI.Abstractions` 是 AG-UI .NET SDK 的协议类型包。它定义 AG-UI 客户端和服务器共用的事件、消息、工具、上下文、能力、中断及序列化类型。

```bash theme={null}
dotnet add package AGUI.Abstractions
```

此包不绑定 HTTP、ASP.NET Core 或特定智能体运行时。它对应于 .NET 版的 `@ag-ui/core`，为事件流和请求数据提供稳定的传输类型。

> [!NOTE]
>
> `AGUI.Abstractions` 面向 `net10.0`、`net9.0`、`net8.0`、
> `netstandard2.0` 和 `net472`。它兼容 AOT，所有可序列化的协议
> 类型均已注册到源生成器生成的 `AGUIJsonSerializerContext` 中。

## SDK 包

.NET SDK 分为若干小包，可独立采用协议类型、传输格式、客户端代码和服务器代码。

| 包 | 用途 |
| - | - |
| `AGUI.Abstractions` | 协议事件、消息、工具、能力、中断及 JSON 序列化。 |
| `AGUI.Formatting` | 事件流格式化器抽象及服务器发送事件（SSE）支持。 |
| `AGUI.Protobuf` | Protobuf 事件流格式化及二进制协议支持。 |
| `AGUI.Client` | 用于访问 AG-UI 端点的 HTTP 客户端和 `IChatClient` 实现。 |
| `AGUI.Server` | 将 `ChatResponseUpdate` 流转换成 AG-UI 事件的框架无关适配器。 |

## 传输格式与一致性

通过服务器发送事件传输 JSON 可以完整保留事件流内容。`AGUI.Formatting` 定义事件流格式化器契约并支持 SSE。`AGUI.Protobuf` 为共享 proto 架构支持的协议子集增加二进制事件流格式化能力。

协议一致性从 `AGUI.Abstractions` 开始。TypeScript 参考 SDK 新增或更改传输类型时，应同步更新对应的 .NET 事件、消息、工具或能力类型，以及 `AGUIJsonSerializerContext` 和兼容性测试数据。只要协议变动新增或更改了 .NET 类型，就应更新公共 API 跟踪文件。

```bash theme={null}
cd sdks/dotnet
dotnet test tests/AGUI.Abstractions.UnitTests/
dotnet test tests/AGUI.Formatting.UnitTests/
dotnet test tests/AGUI.Protobuf.UnitTests/
```

## 类型

以下核心数据结构构成协议的基础。

* [RunAgentInput](https://docs.ag-ui.com/sdk/dotnet/abstractions/types.md#runagentinput) — 运行智能体的输入数据
* [消息类型](https://docs.ag-ui.com/sdk/dotnet/abstractions/types.md#message-types) — 会话、工具、活动和推理消息
* [AGUIContext](https://docs.ag-ui.com/sdk/dotnet/abstractions/types.md#context) — 提供给智能体的上下文信息
* [AGUITool](https://docs.ag-ui.com/sdk/dotnet/abstractions/types.md#tool) — 使用 JSON Schema 参数的工具定义
* [AgentCapabilities](https://docs.ag-ui.com/sdk/dotnet/abstractions/types.md#agentcapabilities) — 结构化能力声明

> [card] [类型参考](https://docs.ag-ui.com/sdk/dotnet/abstractions/types.md)
>
> `AGUI.Abstractions` 中所有协议类型的完整文档

> [card] [多模态输入](https://docs.ag-ui.com/sdk/dotnet/abstractions/multimodal-inputs.md)
>
> 用于文本、图像、音频、视频、文档和二进制输入的用户消息内容片段

## 事件

智能体与前端通过以下事件通信。

* [生命周期事件](https://docs.ag-ui.com/sdk/dotnet/abstractions/events.md#lifecycle-events) — 跟踪运行和步骤
* [文本消息事件](https://docs.ag-ui.com/sdk/dotnet/abstractions/events.md#text-message-events) — 流式传输助手消息
* [工具调用事件](https://docs.ag-ui.com/sdk/dotnet/abstractions/events.md#tool-call-events) — 函数调用生命周期
* [状态管理事件](https://docs.ag-ui.com/sdk/dotnet/abstractions/events.md#state-management-events) — 智能体状态与消息快照
* [推理事件](https://docs.ag-ui.com/sdk/dotnet/abstractions/events.md#reasoning-events) — 支持推理流
* [活动事件](https://docs.ag-ui.com/sdk/dotnet/abstractions/events.md#activity-events) — 结构化进度和临时界面状态
* [特殊事件](https://docs.ag-ui.com/sdk/dotnet/abstractions/events.md#special-events) — 原始事件和自定义事件

> [card] [事件参考](https://docs.ag-ui.com/sdk/dotnet/abstractions/events.md)
>
> `AGUI.Abstractions` 中所有事件类型的完整文档


本文档使用开发者文档平台 [Mintlify](https://mintlify.com) 构建和托管。