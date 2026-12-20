# 原始与自定义事件

> 两种扩展途径及防止其另成一套协议的限制 — 草案

> [!WARNING]
>
> **草案。** 这是 AG-UI 下一版本（1.1）的工作草案，内容仍可能变化，目前尚无 SDK 实现。当前正式版为 [1.0](https://docs.ag-ui.com/spec/1.0.md)，草案的变化见[主要变更](https://docs.ag-ui.com/spec/draft/changelog.md)。

两类事件可承载协议未建模的内容。`RAW` 原样透传提供方原生事件，`CUSTOM` 承载应用自定义事件。二者均独立存在，不开启或关闭自己的条目，在运行中可随时出现。但 `CUSTOM` 会结束同一通道中开启的[分块流](https://docs.ag-ui.com/spec/draft/basic/patterns/streaming.md#closing-a-chunk-stream)，`RAW` 不会。本页的限制旨在避免扩展途径演变成另一套协议。

## `RAW`

原样透传提供方原生事件，供需要协议未建模细节的消费方使用。

```json theme={null}
{
  "type": "RAW",
  "event": { "…the provider's own event…": true },
  "source": "openai"
}
```

* `event` 必填，可为任意 JSON 值。`source` 可选，指明来源提供方或框架。
* 消费方不得由 `RAW` 事件推导协议行为。其内容不能开启、关闭或修改本规范跟踪的任何对象。
* 生产方应在发送标准事件的同时发送 `RAW`，不可用它替代标准事件。*只*用 `RAW` 表达的信息并未纳入协议。

相同载荷也可放在普通事件的 `rawEvent` 字段中，说明某一已转换事件的来源。`RAW` 则用于没有对应转换事件的内容。

## `CUSTOM`

供应用定义自有事件的协议扩展点。

```json theme={null}
{
  "type": "CUSTOM",
  "name": "com.example.cart-updated",
  "value": { "items": 3 }
}
```

* `name` 和 `value` 均必填。没有名称就无法路由值，没有载荷就没有可传递的内容。
* 若不识别 `name`，消费方必须忽略此事件。这是合法流量，不属于[未知内容](https://docs.ag-ui.com/spec/draft/basic/processing.md)，无需剔除或警告。
* 名称由应用定义。生产方应以厂商或应用标识符为前缀，避免多方扩展同一条流时发生冲突。无前缀名称留给协议将来使用。
* 消费方如何处理认识的 `CUSTOM` 事件在协议范围之外。生产方不得依靠 `CUSTOM` 承载规范已经分配给标准事件的语义。例如合规消费方可忽略自定义“消息”，所以它不能充当协议消息。

## 数据类型

[`RawEvent`](https://docs.ag-ui.com/spec/draft/schema#rawevent) 和 [`CustomEvent`](https://docs.ag-ui.com/spec/draft/schema#customevent) 由[模式参考](https://docs.ag-ui.com/spec/draft/schema.md)定义。

## 安全注意事项

透传内容未经校验，模式不限制 `event` 和 `value`，`RAW` 载荷可来自提供方接触的任何来源。消费方必须把两者都当成不可信输入，不得作为标记渲染、执行或据此授权。对 `RAW` 载荷应像对其所概括的网络流量一样谨慎。


本文档由开发者文档平台 [Mintlify](https://mintlify.com) 构建并托管。