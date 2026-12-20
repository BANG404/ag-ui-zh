# 迁移到 1.0

> 逐个 SDK 了解应用或集成迁移到 AG-UI 1.0 时需要调整和可以保留的部分

AG-UI 1.0 首次提供正式规范。[模式定义](https://docs.ag-ui.com/spec/1.0/schema.md)是唯一权威来源，各 SDK 的协议类型都由它生成。过去只体现在 TypeScript 客户端实现中的行为规则也已[写入规范](https://docs.ag-ui.com/spec/1.0.md)。大多数变更都是新增功能。本页聚焦其余变更，按 SDK 说明哪些代码需要修改，哪些仍可直接运行。

协议层面的差异列在规范的[主要变更](https://docs.ag-ui.com/spec/1.0/changelog.md)中。这里解释它们对现有代码的影响。

## 哪些功能依然可用

**0.x 智能体仍可连接 1.0 客户端。** TypeScript 客户端始终启用兼容层，自动转换传入流中的旧格式。五种 `THINKING_*` 事件会转换为对应的 `REASONING_*` 事件，旧版 `binary` 内容部分会按媒体类型转为相应的媒体部分，过去允许整个可选字段为 `null` 的情况则在校验前改为省略字段。每次入站转换都会发出警告。各项兼容措施、替代方案和失效时间见 [`DEPRECATIONS.md`](https://github.com/ag-ui-protocol/ag-ui/blob/main/DEPRECATIONS.md)。失效时间暂定为各项措施编写后十二个月，如果 1.0 延期，会在发布时重新确定日期。到期后旧格式将彻底失效。

**1.0 智能体仍可连接 0.x 客户端。** 1.0 新增的 `RUN_FINISHED.outcome`、子智能体事件、`protocolVersion` 和活动事件都是可选字段或新事件类型。引入版本字段之前的客户端会忽略不认识的内容。

**传输格式不变。** SSE 上的 JSON 和 protobuf 绑定沿用原有分帧方式。除本页列出的例外，1.0 仍读取你现在发送的字段名。

***

## 生产者需声明版本

1.0 生产者必须（MUST）在 `RUN_STARTED` 中声明自身使用的协议版本（参见[版本控制](https://docs.ag-ui.com/spec/1.0/basic/versioning.md)）。模式将该字段设为可选，以便通过字段缺失识别 1.0 之前的生产者。因此，手动构造事件时，任何 SDK 都不会替你添加此字段。请使用 SDK 常量，不要手写版本字符串，也不要照抄 `RunAgentInput.protocolVersion`，这里声明的是生产者自己的版本。

**Python** 构造事件时传入 `protocol_version`。

```python theme={null}
from ag_ui.core import PROTOCOL_VERSION, RunStartedEvent

RunStartedEvent(
    thread_id=input.thread_id,
    run_id=input.run_id,
    protocol_version=PROTOCOL_VERSION,
)
```

**TypeScript** 在 `RUN_STARTED` 对象上设置 `protocolVersion`。

```ts theme={null}
import { EventType, PROTOCOL_VERSION, type RunStartedEvent } from "@ag-ui/core";

const runStarted: RunStartedEvent = {
  type: EventType.RUN_STARTED,
  threadId: input.threadId,
  runId: input.runId,
  protocolVersion: PROTOCOL_VERSION,
};
```

**.NET** 在转换 `ChatResponseUpdate` 流时，`AGUI.Server` 自动构建带有 `AGUIProtocol.Version` 的 `RUN_STARTED`，无需补充。如果将自建的 `RunStartedEvent` 作为更新的 `RawRepresentation` 发出，该事件会原样透传，需自行设置版本字段。

```csharp theme={null}
new RunStartedEvent
{
    ThreadId = threadId,
    RunId = runId,
    ProtocolVersion = AGUIProtocol.Version,
};
```

**中间件与代理**透传生产者的 `RUN_STARTED` 时，必须保持 `protocolVersion` 原样，不得添加、覆盖或删除。该声明标识事件流使用的版本，转发方应报告原生产者的版本。只有将事件流转换到另一版本的层才声明其输出版本。

***

## TypeScript

过去协议行为由 TypeScript 客户端定义，因此三个 SDK 中它的改动最多。

### 省略整个值为 null 的可选字段

可选协议字段没有值时必须省略，包括 `rawEvent`、`RUN_FINISHED.result` 和 `forwardedProps`。`EventEncoder` 和出站 HTTP 输入在传输前会省略这些字段。内存中的智能体也应发出规范格式。

对于一组固定的可选字段，客户端仍兼容旧生产者将整个字段设为 `null` 的做法。校验前客户端会将其视为缺失，并在每次运行中对每个字段警告一次。范围包括任意事件的 `rawEvent` 和 `subagentRunId`、`RUN_STARTED.parentRunId`、`RUN_STARTED.input`、`RUN_FINISHED.result`、`RUN_FINISHED.outcome.pendingToolCallIds`、`RUN_FINISHED.usage[]` 中的 `provider`、`reasoningTokens`、`cachedInputTokens` 和 `cacheWriteInputTokens`、`RUN_ERROR.usage`、`SUBAGENT_FINISHED.result`、`TOOL_CALL_RESULT.role`、恢复条目的 `payload`、媒体部分（`image`、`audio`、`video`、`document`）的 `metadata`、工具的 `parameters` 以及 `RunAgentInput.forwardedProps`。这适用于内存运行、重连、SSE 和 protobuf，也覆盖事件内嵌的消息与输入回显。订阅者收到规范化的事件，例如旧的 `RUN_FINISHED.result: null` 会变为缺少 result 字段。这仅是客户端的兼容处理，协议仍要求生产者省略这些字段。

直接调用模式校验仍然严格，不会经过客户端的事件兼容层。处理旧版 `RunAgentInput` 时，需在调用 `RunAgentInputSchema.parse` 之前自行省略历史上允许为 null 的可选项，即 `forwardedProps`、`tools[].parameters`、`resume[].payload` 和 `messages[].content[]` 中图片、音频、视频、文档部分的 `metadata`。不要递归删除应用数据中的 null，也不要删除原本就禁止 null 的字段中的 null。CopilotKit 共用的 run/connect 请求解析器在本地做了兼容处理，AG-UI 没有公开请求规范化辅助函数。解析器对 `RunAgentInput.state: null` 的兼容行为仍会得到 `undefined`。

兼容范围仅限上述字段。事件或消息的 `metadata: null` 仍然无效，`TEXT_MESSAGE_START.name`、`RUN_ERROR.code`、`usage[].model`、`RunAgentInput.parentRunId` 等可选字段以及消息内嵌的 `subagentRunId` 也不能为 null。必填 JSON 载荷（如 `CUSTOM.value`）中的 null，以及状态、元数据和其他应用数据内部的 null 仍然有效并原样保留。

### zod 是 `@ag-ui/core` 的可选对等依赖

`@ag-ui/core` 主入口仅提供类型和常量，不会加载 zod。校验器移到子路径，导入时需要 zod（`3.25.18` 及以上的 3.x 或任意 `4.x`）。

```ts theme={null}
// before
import { EventSchemas, UserMessageSchema, EventType } from "@ag-ui/core";

// after
import { EventType } from "@ag-ui/core";
import { EventSchemas, UserMessageSchema } from "@ag-ui/core/schemas";
```

```bash theme={null}
npm install @ag-ui/core          # types only — nothing else to install
npm install @ag-ui/core zod      # if you use the validators
```

所有校验器都已迁移，包括旧别名（`EventSchemas`、`*InputPartSchema`、`OptionalMetadataSchema`）和能力模式。`@ag-ui/client` 只重新导出 core 主入口的内容，因此也不再导出校验器。客户端自身仍需 zod 执行校验。它与 `@ag-ui/encoder`、`@ag-ui/proto` 一样将 zod 列为对等依赖，请一起安装。

```bash theme={null}
npm install @ag-ui/client zod
```

### 未知内容不会传到应用代码

所有路径都在中间件之后经过统一的规则检查。无法识别类型的事件会被丢弃并告警。已知事件中的未知属性会被删除，警告会指明属性路径。协议字段的值若格式错误，例如字符串位置出现数字，仍会导致运行失败。

如果订阅者以前读取事件上的非标准属性，现在这些属性会在抵达订阅者前被删除。额外数据请放入 `metadata`，它在所有事件和消息上都允许自定义键，并且不会被剥离。

出站同理，`RunAgentInput` 的未知键会在发送前删除。可以用专门的 `forwardedProps` 将任意 JSON 原样交给智能体。

### 1.0 中更严格的行为

以下两条规则过去执行宽松或只覆盖部分路径，现在适用于所有路径。以前悄然成功的运行可能因此失败。

**检查推理的开始与结束是否配对。** `REASONING_MESSAGE_CONTENT` 或 `REASONING_MESSAGE_END` 指向未开启的消息、关闭未开启的推理区段，或运行结束时仍有区段或消息未关闭，都会导致失败。1.0 之前的 `THINKING_*` 已拒绝孤立片段与重复开启。新增的检查是在 `RUN_FINISHED` 时拒绝未关闭的区段或消息，与文本消息和工具调用一致。区段与推理消息使用独立的命名空间。与 `THINKING_*` 不同，推理消息可以位于区段之外，`REASONING_START` 的 ID 也不会开启推理消息。

**所有路径执行相同的检查。** 未知内容会被删除并告警，已知字段的格式错误会导致失败。纯 SSE、使用中间件和 protobuf 绑定的路径均遵循这一规则。过去在中间件链中展开分块时遇到的未知属性，以及 protobuf 解码时遇到的未知消息角色或补丁操作，都会静默消失。现在它们会到达检查阶段，并在被丢弃时报告。

**`RUN_ERROR` 有意保留原行为。** 生产者发送 `RUN_ERROR` 是合法的，智能体如实报告运行失败符合协议。与 0.x 一样，客户端将事件交给 `onRunErrorEvent`，事件流继续，`runAgent()` 的 Promise 正常兑现。若之后出现 `RUN_STARTED`，同一流中会开始新的运行，其输出会全部生效。如需在智能体报告失败时让 Promise 拒绝，请在自己的 `onRunErrorEvent` 订阅者中抛出异常。

### 已从公共 API 移除的内容

* 五种 `THINKING_*` 事件及其枚举成员、类型、模式和工厂。请改发 `REASONING_*`。上述兼容层仍会转换传入的旧事件流。
* `BinaryInputContent`（`{ type: "binary" }`）。改用带 `source` 的媒体部分，即 `image`、`audio`、`video` 或 `document`。旧格式传入时仍会转换。
* `@ag-ui/client` 的 `stripUnknown` 和 `StripResult`。它们属于规则检查阶段的内部实现。

### 更名与类型变更

* `SubAgentInfo` → `SubagentInfo`，`AgentCapabilities` 上的 `multiAgent.subAgents` → `subagents`。传输键名同步更改，不设别名。继续声明 `subAgents` 会被当作未知键。协议统一将 subagent 拼成一个单词（如 `subagentRunId`）。
* TypeScript 类型中的 `RunAgentInput.tools` 和 `.context` 改为必填。传输时缺失仍表示空，SDK 将其呈现为 `[]`，下游无需收窄类型。
* `AbstractAgent.maxVersion` 已弃用，改用 `maxProtocolVersion`。覆盖旧名称依然有效，每个进程会警告一次。
* 内容部分改按内容类型命名，去掉方向信息。`InputContent` → `ContentPart`、`TextInputContent` → `TextPart`、`ImageInputContent` → `ImagePart`（音频、视频、文档同理）、`InputContentSource` → `PartSource`、`InputContentDataSource` → `DataSource`、`InputContentUrlSource` → `UrlSource`，对应的 `...Schema` 校验器也一起更名。旧名称仍以已弃用别名导出，类型和校验器相同，传输的 `type` 值不变。
* `PartSource` 新增第三种来源 `FileSource`（`type: "file"`），表示模型提供商为已上传数据签发的句柄。穷举 `source.type` 的代码需要添加分支。切勿将 `value` 当作 URL。如果智能体无法将句柄交给提供商，应像处理其他模型不支持的内容一样跳过该部分并告警。
* `ToolMessage.content` 和 `ToolCallResultEvent.content` 现在与 `UserMessage.content` 一样是 `string | ContentPart[]`。将工具结果传给字符串参数前要先收窄类型。`@ag-ui/core` 的 `contentToText()` 会拼接文本部分，`contentHasMedia()` 可判断这样做是否会丢失信息。旧版 `ActionExecutionResult` 桥接层会如此转换并告警。
* 所有内容部分都新增可选 `id`。`TextPart` 与媒体部分一样支持可选 `metadata`。
* 能力声明中的 `execution.maxIterations` 和 `maxExecutionTime` 必须是 JavaScript 安全范围内的非负整数。

### 其他值得关注的变化

客户端在每个 `RunAgentInput` 中声明 `protocolVersion: "1.0"`，并从 `RUN_STARTED` 读取生产者的回应。若对方版本更新或无法解析，客户端会告警。若对端解析器拒绝未知成员，可将 `maxProtocolVersion` 固定到低于当前客户端包所支持的版本，客户端就会省略此字段。

protobuf 解码时，单值消息字段多次出现会被合并，包括嵌套消息、元数据和运行输入。标量以后值为准，重复列表项按顺序追加，省略的字段保留先前值。TypeScript 与 .NET 遵循相同的合并规则。

***

## Python

Python SDK 面向生产者，定义智能体发出的数据结构。变更范围较小，其中一项涉及所有解析其输出的程序。

### 缺失字段直接省略，不发送 `null`

无值字段会从 JSON 中省略。此改动早在 1.0 之前的 `ag-ui-protocol` 0.1.20 就已发布，仅从更早版本升级时需要迁移，但它最可能影响智能体输出解析程序。将 `if payload["parentMessageId"] is None` 等检查改为 `"parentMessageId" not in payload`。作为实际数据的 `null`（如元数据键下、状态快照内或 JSON Patch 的 `add` 操作添加的 `null`）会原样保留。只有表示整个字段缺失的 `null` 会被移除。

### 自动生成的模型取代手写模型

除下方移除或更名的项目，`ag_ui.core` 保留其余全部导出名，改从生成的源码重新导出。构造方式不变，关键字参数使用 snake_case，传输时使用别名。以下三项行为有变化。

* 单值字面量（如 `type` 或固定 `role`）默认采用唯一合法值，无需手写。
* 模式中带默认值的字段（如文本消息的 `role`、补丁的 `replace`）缺失时解析为 `None`，不再填入默认值。
* JSON Patch 操作解析为带类型的操作模型，传输格式不变。

验证沿用宽松行为，保留未知键，并使用 Pydantic 默认的类型转换。严格契约以规范的[测试样例集](https://docs.ag-ui.com/spec/1.0/schema-files.md)为准，SDK 模型允许更宽松的输入。

### 以对象方式读取 JSON Patch 条目

即使用字典构造事件，`StateDeltaEvent.delta` 和 `ActivityDeltaEvent.patch` 中的条目也是带类型的操作模型。将 `patch["path"]` 和 `patch.get("op")` 等字典读取方式改为 `patch.path` 和 `patch.op`。传输的 JSON 不变。

如果补丁库或现有代码要求字典，请逐项调用 `model_dump(by_alias=True)`。启用别名可保留移动、复制操作的 `from` 等传输键名。

```python theme={null}
from ag_ui.core import StateDeltaEvent

event = StateDeltaEvent(delta=[{"op": "replace", "path": "/count", "value": 1}])
operation = event.delta[0]
assert operation.path == "/count"  # Previously: event.delta[0]["path"]
assert operation.op == "replace"  # Previously: event.delta[0].get("op")

patches = [operation.model_dump(by_alias=True) for operation in event.delta]
assert patches == [{"op": "replace", "path": "/count", "value": 1}]
```

兼容旧 SDK 字典和 1.0 模型的适配器可以原样保留字典，仅当条目为模型时调用 `model_dump(by_alias=True)`。

### 已移除的内容

* `ag_ui.core`、`ag_ui.core.types` 和 `ag_ui.core.events` 中的 `MetadataMixin`。生成的协议模型已包含元数据字段，不再导出独立辅助类。删除导入语句。原先继承它的自定义模型应改为继承 `ag_ui.core.types` 的 `ConfiguredBaseModel`，并声明 `metadata: Optional[Metadata] = None`。从 `typing` 导入 `Optional`，从 `ag_ui.core` 导入 `Metadata`。
* `THINKING_*` 事件。请改发 `REASONING_*`。生产者端没有兼容层，TypeScript 客户端会自行转换旧流。
* `BinaryInputContent` 不再是合法的内容部分。`ContentPart` 没有 `binary` 成员，携带该部分的消息无法通过 `RunAgentInput` 校验。类本身仍可从 `ag_ui.core` 导入一个版本周期（见 `DEPRECATIONS.md`），因此旧适配器仍可导入，但 SDK 不会构造该类，旧分支也不会执行。请使用媒体部分。

### 更名

* `SubAgentInfo` → `SubagentInfo`，`MultiAgentCapabilities.sub_agents` → `subagents`（传输键为 `subagents`）。`SubAgentInfo` 作为同一类的别名保留一个版本周期，旧字段和旧传输键不保留。
* `ExecutionCapabilities.max_iterations` 和 `max_execution_time` 现在拒绝负值。
* 内容部分按内容类型命名。`InputContent` → `ContentPart`、`TextInputContent` → `TextPart`、`ImageInputContent` → `ImagePart`（音频、视频、文档同理）、`InputContentSource` → `PartSource`、`InputContentDataSource` → `DataSource`、`InputContentUrlSource` → `UrlSource`。旧名称仍以相同类的别名从 `ag_ui.core` 导出。
* `PartSource` 新增第三种来源 `FileSource`（`type="file"`），表示模型提供商为已上传数据签发的句柄。按来源类处理的代码需添加分支。切勿将 `value` 当作 URL。若智能体无法将句柄交给提供商，应像处理其他不支持的内容一样跳过该部分并告警。
* `ToolMessage.content` 和 `ToolCallResultEvent.content` 现在与 `UserMessage.content` 一样是 `Union[str, List[ContentPart]]`。将工具结果当作 `str` 使用前应先收窄类型。每个部分都支持可选 `id`，`TextPart` 与媒体部分一样支持可选 `metadata`。

***

## .NET

.NET SDK 跨度最大。它是最后一个仍手写协议类型的 SDK，这次还补上了另外两个 SDK 已有的一项能力。

### 自动生成的模型替代约 60 个手写类

除模式移除的项目外，使用者看到的接口不变。密封类和 `[JsonPropertyName]` 传输名称保持一致，写入时省略缺失成员。.NET 对未知内容的容忍度不变，仍按 `System.Text.Json` 的惯例跳过未知属性，不会严格拒绝。

有一处更宽松。对于 SDK 没有对应模型的事件类型，两种流读取器现在都会跳过并记录跟踪警告，流会继续。单独解码一个未知事件仍抛出 `AGUIUnknownEventTypeException`。

### 子智能体

`SUBAGENT_STARTED`、`SUBAGENT_FINISHED` 和 `SUBAGENT_ERROR` 都有对应模型、JSON 处理逻辑和 protobuf 映射器。`SubagentRunId` 只出现在可以标明归属的具体事件上，基类没有此属性。按事件类型分支的消费者要从具体类型读取。处理要求见[子智能体规则](https://docs.ag-ui.com/spec/1.0/events/subagents.md)。

### 已移除的内容

* `AGUIBinaryInputContent` 及其类型常量和转换器分支。`DataContent` 或 `UriContent` 通过 Microsoft.Extensions.AI 边界时，会按媒体类型转成对应媒体部分，文件名存入该部分的元数据。.NET 没有中间件层，不会转换传入的旧部分。`{ "type": "binary" }` 的判别值无法识别，转换器会抛出 `JsonException`，导致整条消息及承载它的快照或运行输入反序列化失败。若生产者仍发出旧格式，必须先升级生产者，1.0 的 .NET 消费者才能读取。

### 更名与类型变更

* `SubAgentInfo` → `SubagentInfo`，`MultiAgentCapabilities.SubAgents` → `Subagents`（传输键为 `subagents`）。不设别名，旧键会被跳过。
* `AgentCapabilities.Custom` 和 `IdentityCapabilities.Metadata` 从 `IDictionary<string, object?>?` 改为 `JsonElement?`，请用 `JsonSerializer.SerializeToElement(...)` 构建。
* `ExecutionCapabilities.MaxIterations` 和 `MaxExecutionTime` 从 `int?` 改为 `long?`。
* 按模式定义，`Tool.Parameters` 和 `RunAgentInput.ForwardedProperties`（传输键为 `forwardedProps`）均为可空的 `JsonElement?`。消息的 `Id` 是不可空字符串，始终写入。
* `AGUIUserContent` → `AGUIContent`。字符串或内容部分的联合类型可用于多种消息。`AGUIToolMessage.Content` 和 `ToolCallResultEvent.Content` 从 `string` 改为 `AGUIContent`，字符串仍可隐式赋值。读回时使用 `Content.Value as string` 或遍历各部分。尽管模式已改名为 `...Part`，内容部分类仍沿用 `AGUI...InputContent` 名称。每个部分都支持可选 `Id`，`AGUITextInputContent` 也像媒体部分一样支持可选 `Metadata`。
* `AGUIInputContentSource` 新增第三个子类 `AGUIInputContentFileSource`（`type: "file"`，常量 `AGUIInputContentSourceTypes.File`），表示模型提供商为已上传数据签发的句柄，可选属性为 `Provider` 和 `MimeType`。按来源类型执行 `switch` 的代码需要添加分支。切勿将 `Value` 当作 URL。若智能体无法将句柄交给提供商，应像处理其他不支持的内容一样跳过该部分并告警。

### 提前编译（AOT）

提前编译时，唯一的解析器是源码生成的序列化器上下文。工具结果按运行时类型序列化。若上下文未注册该类型，会抛出 `NotSupportedException`。1.0 显式注册了 `int`，此前它只是碰巧被包含在内。

***

## 延伸阅读

* [主要变更](https://docs.ag-ui.com/spec/1.0/changelog.md)列出协议差异并链接到对应规范。
* [能力](https://docs.ag-ui.com/spec/1.0/basic/capabilities.md)解释规范明确后，声明某项能力意味着哪些义务。
* [版本控制与兼容性](https://docs.ag-ui.com/spec/1.0/basic/versioning.md)介绍 1.0 端点如何与旧版本通信。


原文由开发者文档平台 [Mintlify](https://mintlify.com) 构建和托管。
