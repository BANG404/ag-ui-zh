# 主要变更

> 1.0 相对 0.x 系列的变化 — 1.0

本页为熟悉 0.x 的评审者列出 1.0 相对 0.x 系列的行为变化，便于直接查看差异。本页仅供参考，具体规范以链接页面为准。

## 重大变更

1. **正式发布规范。** 0.x 定义结构，行为则体现在 TypeScript 客户端中。如今顺序、未知内容与格式错误的区别、警告和归属等规则均采用 [BCP 14](https://datatracker.ietf.org/doc/html/bcp14) 规范用语。结构以[模式](https://docs.ag-ui.com/spec/1.0/schema.md)为准，行为以本文为准。

2. **运行报告结束方式。** `RUN_FINISHED` 可携带 `outcome`，缺省或成功均表示成功，中断结果携带运行等待的内容，[取消结果](https://docs.ag-ui.com/spec/1.0/events/lifecycle.md#cancelled-runs)表示运行在完成前被主动停止。相应新增了 `Interrupt`、[运行输入](https://docs.ag-ui.com/spec/1.0/basic/run-input.md)中的恢复条目及[中断与恢复模式](https://docs.ag-ui.com/spec/1.0/basic/patterns/interrupt-resume.md)。在引入结果之前编写的生产方已经符合要求。

3. **子智能体。** 可归属事件通过 `subagentRunId` 标记委派工作。可用 `SUBAGENT_STARTED` 宣告开始，并以 `SUBAGENT_FINISHED` 或 `SUBAGENT_ERROR` 结束。详见[归属、嵌套、并行及终止规则](https://docs.ag-ui.com/spec/1.0/events/subagents.md)。

4. **Reasoning 替代 Thinking。** 0.x 的 `THINKING_*` 事件已废弃，改用[推理事件族](https://docs.ag-ui.com/spec/1.0/events/reasoning.md)，包括推理区间、按 `messageId` 匹配的流式推理消息，以及供消费方不读取就存储并回传提供方产物的 `REASONING_ENCRYPTED_VALUE`。旧结构在[兼容边界](https://docs.ag-ui.com/spec/1.0/basic/versioning.md#retired-shapes)转换，不直接丢弃。

5. **活动事件。** `ACTIVITY_SNAPSHOT` 和 `ACTIVITY_DELTA` 以内容为对象的消息承载[结构化进度](https://docs.ag-ui.com/spec/1.0/events/activity.md)，使用 JSON Patch 修改。

6. **明确区别未知内容与格式错误。** 未知事件、字段和联合成员先经过转换，再由规则执行阶段丢弃未知事件、剔除未知成员并警告。已知值格式错误则终止。在转换器处理之前不得删除任何内容。两种传输共用同一[处理流水线](https://docs.ag-ui.com/spec/1.0/basic/processing.md)，其中也说明了分块字段保证范围的唯一例外。

7. **明确分块规则。** 首块必须携带开启所需信息（文本的 `messageId` 和角色语义，工具调用的 `toolCallId` 和 `toolCallName`）。后续块可省略，重复字段值冲突时必须终止，见[流式模式](https://docs.ag-ui.com/spec/1.0/basic/patterns/streaming.md)。

8. **二进制传输。** 新增 [HTTP + Protobuf 绑定](https://docs.ag-ui.com/spec/1.0/basic/transports/http-protobuf.md)规范，按媒体类型协商，采用 4 字节长度前缀帧，从同一模式生成，使用共享字节样本集确保跨实现一致。

9. **模式包含能力声明。** 三份手写的 SDK `AgentCapabilities` 声明现在统一在模式中定义，并为各 SDK 生成。省略表示未声明，声明仅供参考，以事件流为准。获取方式留给实现，见[能力](https://docs.ag-ui.com/spec/1.0/basic/capabilities.md)。子智能体列表改用与 `subagentRunId` 一致的 `subagents`，不再读取旧键 `subAgents`。

10. **工具结果可携带内容部分。** `TOOL_CALL_RESULT.content` 及其生成的工具消息接受字符串或与用户消息相同的有序内容部分列表。因此工具可直接返回文档、图片或搜索结果，无需转成字符串，见[工具调用](https://docs.ag-ui.com/spec/1.0/events/tool-calls.md#result-content)。为适应双向传递，名称不再带方向，例如 `InputContent` → `ContentPart`、`TextInputContent` → `TextPart`、`ImageInputContent` → `ImagePart`、`InputContentSource` → `PartSource`（含 `DataSource` 和 `UrlSource`）。线上各 `type` 值不变，仅定义名和锚点变化，SDK 保留旧名作为别名。各部分新增可选 `id`，文本部分也像媒体部分一样获得 `metadata`。为日后助手消息支持内容部分，保留 `ReasoningPart`、`ToolCallPart` 和 `AssistantPart`。

## 次要变更

1. 运行输入的 `tools` 和 `context` 均可选，缺省与空列表等价，见[运行输入](https://docs.ag-ui.com/spec/1.0/basic/run-input.md)。
2. 元数据合并成为规范要求。逐键合并，后写覆盖先写，不递归，各事件族有各自的合并目标。`ag-ui` 是保留键，见[元数据](https://docs.ag-ui.com/spec/1.0/basic/metadata.md)。
3. 可选字段无值就省略，不得发送 `null`，见[事件模型](https://docs.ag-ui.com/spec/1.0/basic.md#absent-means-absent)。
4. `RUN_FINISHED` 和 `RUN_ERROR` 可按提供方报告词元用量，统一核算。输入和输出为总数，缓存与推理词元是其中的子集，缓存读写分别报告。统计按运行划界，含子智能体的调用，不含子运行或恢复运行的调用，见[运行与步骤](https://docs.ag-ui.com/spec/1.0/events/lifecycle.md#token-usage)。
5. 因前端工具调用停止时，运行以成功结束，不算中断。成功结果可在 `pendingToolCallIds` 列出未回答的调用，见[工具调用](https://docs.ag-ui.com/spec/1.0/events/tool-calls.md#frontend-tools)。
6. 输入消息可用 URL、内联数据或提供方文件句柄承载文本、图像、音频、视频和文档等多模态内容。1.0 新增的 `file` 来源用于已上传至模型提供方的字节，见[运行输入](https://docs.ag-ui.com/spec/1.0/basic/run-input.md#provider-file-handles)。
7. `TOOL_CALL_RESULT` 自成一条消息，不重新开启对应调用，见[工具调用](https://docs.ag-ui.com/spec/1.0/events/tool-calls.md)。
8. 允许在 `RUN_FINISHED` 后收到迟到的 `RUN_ERROR`，报告宣告成功后才显现的故障，见[运行与步骤](https://docs.ag-ui.com/spec/1.0/events/lifecycle.md)。
9. 消费方要区分主动拒绝流和运行自行报告失败。将运行视为失败意味着明确告知失败，绝不报告成功，具体 API 形式由实现决定，见[运行与步骤](https://docs.ag-ui.com/spec/1.0/events/lifecycle.md#error-handling)。
10. 协议版本在带内传递。消费方通过 `RunAgentInput.protocolVersion` 声明，生产方通过 `RUN_STARTED.protocolVersion` 回复自己的版本。缺省表示对端早于版本机制，见[版本管理](https://docs.ag-ui.com/spec/1.0/basic/versioning.md#version-negotiation)。


本文档由开发者文档平台 [Mintlify](https://mintlify.com) 构建并托管。