# 主要变更

> 草案相对 1.0 的变化，以及 1.0 相对 0.x 系列的变化 — 草案

> [!WARNING]
>
> **草案。** 这是 AG-UI 下一版本（1.1）的工作草案，内容仍可能变化，目前尚无 SDK 实现。当前正式版为 [1.0](https://docs.ag-ui.com/spec/1.0.md)，草案的变化见[主要变更](https://docs.ag-ui.com/spec/draft/changelog.md)。

本页先列出草案相对 [1.0](https://docs.ag-ui.com/spec/1.0.md) 的变化，再列出 1.0 相对 0.x 系列的行为变化，方便熟悉早期版本的评审者直接查看差异。本页仅供参考，具体规范以链接页面为准。

## 1.1 的变化

此处汇总自 1.0 以来的变化。每项变更均链接到对应的拉取请求和修改的章节。相应章节也带有“1.1 新增”标记，便于双向查找。

1.1 是次版本，仅增加功能。根据[版本规则](https://docs.ag-ui.com/spec/draft/basic/versioning.md)，以下每项新增内容都必须能被 1.0 对端安全处理。

要查看完整文本差异，请在已检出的[仓库](https://github.com/ag-ui-protocol/ag-ui)中运行 `git diff --no-index docs/spec/1.0 docs/spec/draft`。

### 重大变更

暂无。

### 次要变更

1. **`encryptedValueType`。** 凡是承载 `encryptedValue` 的位置，包括 `REASONING_ENCRYPTED_VALUE` 事件、消息和工具调用，均可同时携带生产方命名的产物类型，便于回放历史时恢复正确的提供方内容块，如 Anthropic 思考签名或 `redacted_thinking` 块。取值由生产方定义，消费方将类型和值一起保存、回传，不解读。此字段可选，1.0 对端会警告并剔除它，继续运行，见[推理](https://docs.ag-ui.com/spec/draft/events/reasoning.md#encryptedvaluetype)和 [#2888](https://github.com/ag-ui-protocol/ag-ui/pull/2888)。

2. **流式工具结果可报告失败。** `TOOL_CALL_RESULT` 新增 `ToolMessage` 已有的可选 `error`，方便消费方在流式运行期间直接显示调用失败，无须等到 `MESSAGES_SNAPSHOT`。字符串表示工具调用失败。生产方不得发送空字符串，消费方即便收到空字符串也按失败处理，并把它复制到事件生成的工具消息。缺少 `error` 不能证明成功。后续快照除非修正结果，否则仍要包含相同的 `error`。`content` 也应向模型说明情况，因为丢弃该字段的对端只能保留 `content`。按处理模型执行的 1.0 对端剔除该字段后继续运行，JSON 会警告，protobuf 静默跳过。宽松实现也可能直接保留或静默丢弃，见[工具调用](https://docs.ag-ui.com/spec/draft/events/tool-calls.md#error)和 [#3232](https://github.com/ag-ui-protocol/ag-ui/pull/3232)。

### 模式变更

1. `ReasoningEncryptedValueEvent`、所有携带 `encryptedValue` 的消息类型及 `ToolCall` 新增可选字符串 `encryptedValueType`。Protobuf 在 `Message`、`ReasoningEncryptedValueEvent` 和 `ToolCall` 末尾追加 `encrypted_value_type`，现有字段编号不变，见 [#2888](https://github.com/ag-ui-protocol/ag-ui/pull/2888)。

2. `ToolCallResultEvent` 新增可选字符串 `error`。Protobuf 在 `ToolCallResultEvent` 末尾追加 `error`，现有字段编号不变。`ToolMessage.error` 不变，见 [#3232](https://github.com/ag-ui-protocol/ag-ui/pull/3232)。

## 1.0 的变化

### 重大变更

1. **正式发布规范。** 0.x 定义结构，行为则体现在 TypeScript 客户端中。如今顺序、未知内容与格式错误的区别、警告和归属等规则均采用 [BCP 14](https://datatracker.ietf.org/doc/html/bcp14) 规范用语。结构以[模式](https://docs.ag-ui.com/spec/draft/schema.md)为准，行为以本文为准。

2. **运行报告结束方式。** `RUN_FINISHED` 可携带 `outcome`，缺省或成功均表示成功，中断结果携带运行等待的内容，[取消结果](https://docs.ag-ui.com/spec/draft/events/lifecycle.md#cancelled-runs)表示运行在完成前被主动停止。相应新增了 `Interrupt`、[运行输入](https://docs.ag-ui.com/spec/draft/basic/run-input.md)中的恢复条目及[中断与恢复模式](https://docs.ag-ui.com/spec/draft/basic/patterns/interrupt-resume.md)。在引入结果之前编写的生产方已经符合要求。

3. **子智能体。** 可归属事件通过 `subagentRunId` 标记委派工作。可用 `SUBAGENT_STARTED` 宣告开始，并以 `SUBAGENT_FINISHED` 或 `SUBAGENT_ERROR` 结束。详见[归属、嵌套、并行及终止规则](https://docs.ag-ui.com/spec/draft/events/subagents.md)。

4. **Reasoning 替代 Thinking。** 0.x 的 `THINKING_*` 事件已废弃，改用[推理事件族](https://docs.ag-ui.com/spec/draft/events/reasoning.md)，包括推理区间、按 `messageId` 匹配的流式推理消息，以及供消费方不读取就存储并回传提供方产物的 `REASONING_ENCRYPTED_VALUE`。旧结构在[兼容边界](https://docs.ag-ui.com/spec/draft/basic/versioning.md#retired-shapes)转换，不直接丢弃。

5. **活动事件。** `ACTIVITY_SNAPSHOT` 和 `ACTIVITY_DELTA` 以内容为对象的消息承载[结构化进度](https://docs.ag-ui.com/spec/draft/events/activity.md)，使用 JSON Patch 修改。

6. **明确区别未知内容与格式错误。** 未知事件、字段和联合成员先经过转换，再由规则执行阶段丢弃未知事件、剔除未知成员并警告。已知值格式错误则终止。在转换器处理之前不得删除任何内容。两种传输共用同一[处理流水线](https://docs.ag-ui.com/spec/draft/basic/processing.md)，其中也说明了分块字段保证范围的唯一例外。

7. **明确分块规则。** 首块必须携带开启所需信息（文本的 `messageId` 和角色语义，工具调用的 `toolCallId` 和 `toolCallName`）。后续块可省略，重复字段值冲突时必须终止，见[流式模式](https://docs.ag-ui.com/spec/draft/basic/patterns/streaming.md)。

8. **二进制传输。** 新增 [HTTP + Protobuf 绑定](https://docs.ag-ui.com/spec/draft/basic/transports/http-protobuf.md)规范，按媒体类型协商，采用 4 字节长度前缀帧，从同一模式生成，使用共享字节样本集确保跨实现一致。

9. **模式包含能力声明。** 三份手写的 SDK `AgentCapabilities` 声明现在统一在模式中定义，并为各 SDK 生成。省略表示未声明，声明仅供参考，以事件流为准。获取方式留给实现，见[能力](https://docs.ag-ui.com/spec/draft/basic/capabilities.md)。子智能体列表改用与 `subagentRunId` 一致的 `subagents`，不再读取旧键 `subAgents`。

10. **工具结果可携带内容部分。** `TOOL_CALL_RESULT.content` 及其生成的工具消息接受字符串或与用户消息相同的有序内容部分列表。因此工具可直接返回文档、图片或搜索结果，无需转成字符串，见[工具调用](https://docs.ag-ui.com/spec/draft/events/tool-calls.md#result-content)。为适应双向传递，名称不再带方向，例如 `InputContent` → `ContentPart`、`TextInputContent` → `TextPart`、`ImageInputContent` → `ImagePart`、`InputContentSource` → `PartSource`（含 `DataSource` 和 `UrlSource`）。线上各 `type` 值不变，仅定义名和锚点变化，SDK 保留旧名作为别名。各部分新增可选 `id`，文本部分也像媒体部分一样获得 `metadata`。为日后助手消息支持内容部分，保留 `ReasoningPart`、`ToolCallPart` 和 `AssistantPart`。

### 次要变更

1. 运行输入的 `tools` 和 `context` 均可选，缺省与空列表等价，见[运行输入](https://docs.ag-ui.com/spec/draft/basic/run-input.md)。
2. 元数据合并成为规范要求。逐键合并，后写覆盖先写，不递归，各事件族有各自的合并目标。`ag-ui` 是保留键，见[元数据](https://docs.ag-ui.com/spec/draft/basic/metadata.md)。
3. 可选字段无值就省略，不得发送 `null`，见[事件模型](https://docs.ag-ui.com/spec/draft/basic.md#absent-means-absent)。
4. `RUN_FINISHED` 和 `RUN_ERROR` 可按提供方报告词元用量，统一核算。输入和输出为总数，缓存与推理词元是其中的子集，缓存读写分别报告。统计按运行划界，含子智能体的调用，不含子运行或恢复运行的调用，见[运行与步骤](https://docs.ag-ui.com/spec/draft/events/lifecycle.md#token-usage)。
5. 因前端工具调用停止时，运行以成功结束，不算中断。成功结果可在 `pendingToolCallIds` 列出未回答的调用，见[工具调用](https://docs.ag-ui.com/spec/draft/events/tool-calls.md#frontend-tools)。
6. 输入消息可用 URL、内联数据或提供方文件句柄承载文本、图像、音频、视频和文档等多模态内容。1.0 新增的 `file` 来源用于已上传至模型提供方的字节，见[运行输入](https://docs.ag-ui.com/spec/draft/basic/run-input.md#provider-file-handles)。
7. `TOOL_CALL_RESULT` 自成一条消息，不重新开启对应调用，见[工具调用](https://docs.ag-ui.com/spec/draft/events/tool-calls.md)。
8. 允许在 `RUN_FINISHED` 后收到迟到的 `RUN_ERROR`，报告宣告成功后才显现的故障，见[运行与步骤](https://docs.ag-ui.com/spec/draft/events/lifecycle.md)。
9. 消费方要区分主动拒绝流和运行自行报告失败。将运行视为失败意味着明确告知失败，绝不报告成功，具体 API 形式由实现决定，见[运行与步骤](https://docs.ag-ui.com/spec/draft/events/lifecycle.md#error-handling)。
10. 协议版本在带内传递。消费方通过 `RunAgentInput.protocolVersion` 声明，生产方通过 `RUN_STARTED.protocolVersion` 回复自己的版本。缺省表示对端早于版本机制，见[版本管理](https://docs.ag-ui.com/spec/draft/basic/versioning.md#version-negotiation)。


本文档由开发者文档平台 [Mintlify](https://mintlify.com) 构建并托管。