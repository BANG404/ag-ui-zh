# OpenBot

> AG-UI 团队为 AG-UI 智能体打造的开放工作空间和组织级运行管理平台。

[探索 OpenBot](https://open.bot/?utm_source=ag-ui-docs\&utm_medium=referral\&utm_campaign=openbot\&utm_content=openbot-page-top)

OpenBot<sup>™</sup>

AG-UI 把智能体接入人们日常使用的应用，OpenBot 就是其中之一。无论使用哪种框架，它都能运行你已有的 AG-UI 智能体，为企业中的个人和团队提供以下能力。

* **按用户认证工具**，以各自的权限执行操作。
* **每个用户和 Bot 都有持久化计算机**，私有沙箱会保留状态。
* **每个 Bot 独立学习**，从对话、浏览器操作或你的指导中积累经验。
* **组织内共享**，供团队协作使用（本地免费版不含此功能）。
* **可嵌入的开源前端**，采用 MIT 许可证。
* **接入自己的 SSO 和 SAML**，支持 SCIM（Cloud 和 Business 版）。
* **完整的企业治理**，包括逐项操作审计和组织访问控制（Cloud 和 Business 版）。
* **例行任务与触发器**，可按计划或事件执行。
* **主动提醒**，Bot 会主动提出需要你处理的事项。

OpenBot 支持网页、Mac 和 Windows。iOS、Android、Slack 和 Microsoft Teams 版本已开放抢先体验。

## 对 AG-UI 开发者的意义

**保留现有智能体。** 提示词、工具和编排逻辑都留在原处。OpenBot 通过 AG-UI 连接你的智能体。

**获得完整的运行管理环境。** OpenBot 提供登录、个人权限、计算机、学习、共享和调度功能。智能体的流式输出、工具活动和输入请求都是 AG-UI 事件，接入即可使用。

**每个 Bot 都可以有专属界面。** 可以为各个 Bot 配置自定义界面和生成式 UI。例如，商业智能 Bot 可以在针对分析优化的环境中运行，生成仪表盘和图表来回答问题。

**用户可以在同一处使用所有智能体。** 无论用户从哪里打开 OpenBot，都能在内置 Bot 旁找到你的智能体。

## 连接智能体

**1. 通过 AG-UI 提供智能体服务**

可以部署在任意位置，只需确保 OpenBot 能访问其 AG-UI 端点。如果框架已有 [AG-UI 集成](https://docs.ag-ui.com/integrations.md)，集成会完成这一步。如需手动实现，请参阅[构建服务端](https://docs.ag-ui.com/quickstart/server.md)。

**2. 将智能体添加为 Bot**

在 OpenBot 中打开 **Bots → New Bot**，选择 **Connect a custom agent**。输入智能体地址，必要时填写密钥。OpenBot 以只写方式保存密钥，并通过授权请求头发送。

**3. 试运行一个小任务**

给 Bot 一个简短的任务，检查是否收到回复和工具活动。

> [!NOTE]
>
> 如果自行托管 OpenBot，且智能体使用私有地址，请将其主机名加入 `AGENT_ENDPOINT_ALLOWED_HOSTS`。详见[配置指南](https://github.com/CopilotKit/OpenBot/blob/main/docs/configuration.md)。

## 选择运行方式

OpenBot 开源，可在个人计算机上免费运行。OpenBot for Business 还提供共享工作空间，由你在自己的云环境中托管。

[探索 OpenBot](https://open.bot/?utm_source=ag-ui-docs\&utm_medium=referral\&utm_campaign=openbot\&utm_content=openbot-page-get)


原文由开发者文档平台 [Mintlify](https://mintlify.com) 构建和托管。
