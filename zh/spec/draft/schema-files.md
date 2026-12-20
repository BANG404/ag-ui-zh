# 模式文件

> 机器可读的模式、地址和使用方法 — 草案

> [!WARNING]
>
> **草案。** 这是 AG-UI 下一版本（1.1）的工作草案，内容仍可能变化，目前尚无 SDK 实现。当前正式版为 [1.0](https://docs.ag-ui.com/spec/1.0.md)，草案的变化见[主要变更](https://docs.ag-ui.com/spec/draft/changelog.md)。

结构以模式为准，包括字段列表、必填要求、类型和判别字段的允许值。可从本页获取模式。

## 文件

> [schema.json](https://docs.ag-ui.com/spec/draft/schema.json)
>
> 完整的草案模式，包含所有事件、消息和运行输入。

```
https://ag-ui.com/spec/draft/schema.json
```

文件在自身的 `$id` 中声明该地址。支持跟随引用的校验器无需配置即可据此解析。该地址直接提供文件，无重定向，且响应带跨域头，浏览器工具可直接读取。

文件采用 [JSON Schema draft 2020-12](https://json-schema.org/draft/2020-12/release-notes)。各定义均可通过锚点访问，如 `#TextMessageStartEvent` 和 `#RunAgentInput`，工具无需拆分文件即可定位单一结构。

## 使用方法

```bash theme={null}
curl -sS https://ag-ui.com/spec/draft/schema.json -o ag-ui-1.0.json
```

可以对照完整模式验证事件，由判别字段选择成员。若已知结构，也可以只针对某个锚点验证。

模式在协议严格之处保持严格。固定结构的对象是封闭的，校验器会拒绝协议未描述的内容。`metadata` 和 JSON Patch 操作等有意开放的对象则保持开放，允许消费方放入任意内容。严格校验适用于编写和测试。*运行时*消费方须按[处理模型](https://docs.ag-ui.com/spec/draft/basic/processing.md)接受未知内容再剔除，不能直接把严格模式接到接收路径上就声称合规。

## 模式未规定的内容

排序、生命周期、归属、错误处理和兼容性属于行为，JSON Schema 无法表达。详见从[概览](https://docs.ag-ui.com/spec/draft.md)开始的其余规范页面。


本文档由开发者文档平台 [Mintlify](https://mintlify.com) 构建并托管。