# 构建应用

> 使用兼容 AG-UI 的事件流构建智能体应用

# 简介

AG-UI 是一种简洁的事件驱动协议，允许任意智能体将丰富的结构化输出流式传送到任意客户端，可用于连接各类智能体系统和客户端。

任何能接收、展示并响应 AG-UI 事件的系统都可以充当客户端。已有客户端和集成的更多信息见[集成](https://docs.ag-ui.com/integrations.md)页面。

# 自动设置

AG-UI 提供命令行工具，可自动使用任意客户端和服务器创建新应用或生成项目骨架。

```sh theme={null}
npx create-ag-ui-app@latest
```

![](https://copilotkit-public-assets.s3.us-east-1.amazonaws.com/docs/ag-ui/quickstart.gif)

设置完成后，使用以下命令启动服务器。

```sh theme={null}
npm run dev
```

如果选择了 CopilotKit 示例，打开 [http://localhost:3000](http://localhost:3000) 即可查看应用的运行效果。


本文档使用开发者文档平台 [Mintlify](https://mintlify.com) 构建并托管。