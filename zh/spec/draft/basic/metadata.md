# 元数据

> 各类对象的开放通道、承载内容、合并方式和目标 — 草案

> [!WARNING]
>
> **草案。** 这是 AG-UI 下一版本（1.1）的工作草案，内容仍可能变化，目前尚无 SDK 实现。当前正式版为 [1.0](https://docs.ag-ui.com/spec/1.0.md)，草案的变化见[主要变更](https://docs.ag-ui.com/spec/draft/changelog.md)。

协议中几乎所有对象都有可选的 `metadata`，包括事件、消息、工具调用、工具、中断和恢复条目。应用可借此随数据传递协议未建模的内容，如提供方名称、延迟、结束原因、词元数和追踪键。

## 取值

`metadata` 允许任意键，其值可为任意 JSON 值，包括有实际含义的 `null`。字段本身必须省略或为对象，不得为 `null`。

未知元数据键完全合法，[处理模型](https://docs.ag-ui.com/spec/draft/basic/processing.md)不会剔除任何此类键。

## 键

`ag-ui` 留作协议自用，其余键供应用使用。生产方应给自定义键加上厂商或应用名前缀，避免多方扩展同一流时冲突。

## 合并

流式条目由多个事件组成，词元用量、结束原因等往往到最后才确定。因此消费方必须持续逐键合并构成条目的每个事件的元数据，同一键以后写入的值为准。

合并不得递归。新值完整替换旧值，即使是对象或数组也整体替换。

## 各事件的元数据合并到何处

合并目标是事件构建的对象，未必是消息。

| 事件 | 合并目标 |
| - | - |
| `TEXT_MESSAGE_START` / `CONTENT` / `END` | 文本消息 |
| `REASONING_MESSAGE_START` / `CONTENT` / `END` | 推理消息 |
| `TOOL_CALL_START` / `ARGS` / `END` | **工具调用自身**，不合并到所属助手消息 |
| `TOOL_CALL_RESULT` | 该事件生成的工具消息 |
| `ACTIVITY_SNAPSHOT` / `ACTIVITY_DELTA` | 活动消息，替换快照保留已累积的元数据 ([活动](https://docs.ag-ui.com/spec/draft/events/activity.md)) |
| 分块 (`*_CHUNK`) | 与合成事件的合并目标一致 ([分块元数据](https://docs.ag-ui.com/spec/draft/basic/patterns/streaming.md#chunk-metadata)) |
| 其他事件 (`RUN_*`, `STEP_*`, 快照, `RAW`, `CUSTOM`, …) | 无，见下文 |

> [!NOTE]
>
> 工具调用的元数据归调用自身所有。一条助手消息可包含多次工具调用，若合并到父消息，结果就取决于调用交错的顺序。各自保留才能避免歧义。

不生成持久条目的事件没有合并目标。元数据归事件自身，中间件和流观察者可见。消费方可以另行展示或记录，例如在运行记录中保存 `RUN_FINISHED` 的元数据，协议不作强制要求。

## 已存储的元数据

消息、工具调用、工具、中断及恢复条目将 `metadata` 作为普通字段存储。只有上表所列事件会合并进去。[运行输入](https://docs.ag-ui.com/spec/draft/basic/run-input.md)中的工具元数据或中断元数据随所属对象传递。

## 数据类型

[`Metadata`](https://docs.ag-ui.com/spec/draft/schema#metadata) 由[模式参考](https://docs.ag-ui.com/spec/draft/schema.md)定义，各承载对象的条目均列出其 `metadata` 字段。


本文档由开发者文档平台 [Mintlify](https://mintlify.com) 构建并托管。