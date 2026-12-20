# 概览

> 服务器适配器包概览

# AGUI.Server

`AGUI.Server` 是 AG-UI 的 .NET 服务器适配器。它将 `Microsoft.Extensions.AI.IChatClient` 流转换为 AG-UI 协议事件，使任意聊天客户端都能作为 AG-UI 端点接收 `RunAgentInput`，并将 AG-UI 事件流式传输到前端界面。

```bash theme={null}
dotnet add package AGUI.Server
```

## 核心思路

无需学习新的智能体编程模型，只需托管一个 `IChatClient`。

此包将 AG-UI 请求正文适配为 `Microsoft.Extensions.AI` 消息和选项，调用聊天客户端，再将流式传输的 `ChatResponseUpdate` 值转换回 AG-UI 协议事件。

## 依赖项

`AGUI.Server` 尽量精简，仅依赖以下组件。

* `AGUI.Abstractions` 中的 [AG-UI 协议类型](https://docs.ag-ui.com/sdk/dotnet/abstractions/events.md)
* `Microsoft.Extensions.AI.Abstractions`

它不依赖 ASP.NET Core 或任何 Web 框架。你可以在任意 Web 框架中托管适配器（示例和文档使用 ASP.NET Core）。它也不依赖 .NET AG-UI 客户端包。服务器包和客户端包共享协议类型，同时保持独立。

> [!NOTE]
>
> 服务器包面向 `net10.0`、`net9.0` 和 `net8.0`。

## 托管层职责

托管层负责以下协议细节。

* 将 `RunAgentInput.Messages` 转换为 `ChatMessage` 值
* 将 `RunAgentInput.Resume` 转为 MEAI 审批和中断响应内容，把数据传至 `InterruptResponseContent`，对非工具中断还会传递元数据
* 将客户端声明的工具安装到 `ChatOptions` 上
* 在 `ChatOptions.AdditionalProperties[AGUIConstants.RunAgentInputKey]` 下保存原始输入
* 发出 `RUN_STARTED` 和终止时的 `RUN_FINISHED` 结果
* 将文本、推理、工具调用、工具结果、状态、原始事件和中断映射为 AG-UI 事件
* 通过服务器发送事件流式传输结果

## 验证与框架职责

服务器测试验证 `RunAgentInput` 转换为 `ChatMessage` 和 `ChatOptions`，恢复数据转换为标准 MEAI 响应内容，生命周期事件正常发出，流式 `ChatResponseUpdate` 值转换为预期的文本、推理、工具、状态、原始、自定义和中断事件。通过 `ChatResponseUpdate.RawRepresentation` 提供的原始 AG-UI 事件（包括 `RUN_ERROR`）会被透传。

```bash theme={null}
cd sdks/dotnet
dotnet test tests/AGUI.Server.UnitTests/
dotnet test tests/AGUI.Hosting.AspNetCore.IntegrationTests/
```

SDK 负责 AG-UI 与 `Microsoft.Extensions.AI` 的通用桥接，框架特有的映射由使用方框架负责。例如，Microsoft Agent Framework 可用 `AGUI.Server` 实现通用桥接，再通过 `AGUIStreamOptions` 或原始 AG-UI 事件映射自己的工作流、步骤和智能体事件。

## 服务器与客户端配合使用

构建 AG-UI 服务器时使用 `AGUI.Server`。.NET 代码需要以 `IChatClient` 的方式调用 AG-UI 端点时，使用 [AGUI.Client](https://docs.ag-ui.com/sdk/dotnet/client/overview.md)。

> [card] [端点](https://docs.ag-ui.com/sdk/dotnet/hosting/endpoints.md)
>
> 构建标准 ASP.NET Core AG-UI 端点

> [card] [扩展机制](https://docs.ag-ui.com/sdk/dotnet/hosting/extensibility.md)
>
> 通过 AGUIStreamOptions 自定义流转换


本文档使用开发者文档平台 [Mintlify](https://mintlify.com) 构建和托管。