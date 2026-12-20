# v0.9.1 JSON Schema

> A2UI v0.9.1 线上消息、通用类型、数据模型和能力的规范 JSON Schema。

规范 URL：https://a2ui.org/specification/v0.9.1/schemas/

A2UI v0.9.1 在从 `specification/v0_9_1/json/` 引入的 10 个规范 JSON Schema 中定义了线上消息、共享类型、数据模型和能力协商载荷。版本 `v0.9.1` 取代 `v0.9`。每个 schema 都在 `https://a2ui.org/specification/v0_9_1/` 下声明自己的 `$id`，但 `common_types.json` 除外，v0.9.1 与 v0.9 共享该文件且未作更改，它保留其 `v0_9` 的 `$id`；因此，解析相对 `catalog.json` 引用的验证器应在 `https://a2ui.org/specification/v0_9_1/catalog.json` 和 `https://a2ui.org/specification/v0_9/catalog.json` 两处都注册当前活动的 catalog。关于参考组件 catalog schema，请参见 [v0.9.1 基础 Catalog 指南](https://a2ui.org/specification/v0.9.1-basic-catalog-implementation-guide/#basic_catalog.json)。关于当前版本，请参见 [v1.0 JSON Schema](https://a2ui.org/specification/v1.0/schemas/)。

## 线上消息

### server_to_client.json

- 原始 JSON Schema：[server_to_client.json](https://a2ui.org/specification/v0_9_1/json/server_to_client.json)

### client_to_server.json

- 原始 JSON Schema：[client_to_server.json](https://a2ui.org/specification/v0_9_1/json/client_to_server.json)

## 通用类型

### common_types.json

- 原始 JSON Schema：[common_types.json](https://a2ui.org/specification/v0_9_1/json/common_types.json)

## 数据模型

### client_data_model.json

- 原始 JSON Schema：[client_data_model.json](https://a2ui.org/specification/v0_9_1/json/client_data_model.json)

## 能力

### server_capabilities.json

- 原始 JSON Schema：[server_capabilities.json](https://a2ui.org/specification/v0_9_1/json/server_capabilities.json)

### client_capabilities.json

- 原始 JSON Schema：[client_capabilities.json](https://a2ui.org/specification/v0_9_1/json/client_capabilities.json)

## 批处理与包装器

### server_to_client_list.json

- 原始 JSON Schema：[server_to_client_list.json](https://a2ui.org/specification/v0_9_1/json/server_to_client_list.json)

### client_to_server_list.json

- 原始 JSON Schema：[client_to_server_list.json](https://a2ui.org/specification/v0_9_1/json/client_to_server_list.json)

### server_to_client_list_wrapper.json

- 原始 JSON Schema：[server_to_client_list_wrapper.json](https://a2ui.org/specification/v0_9_1/json/server_to_client_list_wrapper.json)

### client_to_server_list_wrapper.json

- 原始 JSON Schema：[client_to_server_list_wrapper.json](https://a2ui.org/specification/v0_9_1/json/client_to_server_list_wrapper.json)