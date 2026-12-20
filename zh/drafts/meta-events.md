# 元事件

> 独立于智能体运行的标注与信号

# 元事件提案

## 摘要

### 问题

目前 AG-UI 事件与智能体运行紧密耦合，缺少标准方式来向事件流附加独立于执行生命周期的用户反馈、标注或外部信号。

### 动机

本扩展引入**元事件（MetaEvents）**。这类事件独立于智能体运行，可以出现在事件流中的任意位置，用于为序列化的事件流附加标注、信号或反馈。它们可以来自用户、客户端或外部系统，例如用户对某条消息点赞或点踩。

## 状态

* **状态**：草案
* **作者**：Markus Ecker ([mail@mme.xyz](mailto:mail@mme.xyz))

## 详细规范

### 概览

本提案引入以下机制。

* 用于附加旁路标注的 **MetaEvent** 新类型
* 可出现在流中任意位置的事件
* 对用户反馈、标签和外部标注的支持
* 可扩展的载荷结构，用于承载应用专属数据

## 新类型 MetaEvent

```typescript theme={null}
type MetaEvent = BaseEvent & {
  type: EventType.META
  /**
   * Application-defined type of the meta event.
   * Examples: "thumbs_up", "thumbs_down", "tag", "note"
   */
  metaType: string

  /**
   * Application-defined payload.
   * May reference other entities (e.g., messageId) or contain freeform data.
   */
  payload: Record<string, unknown>
}
```

### 主要特征

* **独立于运行**。元事件不绑定任何特定运行的生命周期。
* **位置灵活**。可以出现在运行之前、之间或之后。
* **来源多样**。可以来自用户、客户端或外部系统。
* **可扩展**。应用自行定义 metaType 值和载荷模式。

## 实现示例

### 用户反馈

**点赞**

```json theme={null}
{
  "id": "evt_123",
  "ts": 1714063982000,
  "type": "META",
  "metaType": "thumbs_up",
  "payload": {
    "messageId": "msg_456",
    "userId": "user_789"
  }
}
```

**点踩并说明原因**

```json theme={null}
{
  "id": "evt_124",
  "ts": 1714063985000,
  "type": "META",
  "metaType": "thumbs_down",
  "payload": {
    "messageId": "msg_456",
    "userId": "user_789",
    "reason": "inaccurate",
    "comment": "The calculation seems incorrect"
  }
}
```

### 标注

**用户备注**

```json theme={null}
{
  "id": "evt_789",
  "ts": 1714064001000,
  "type": "META",
  "metaType": "note",
  "payload": {
    "text": "Important question to revisit",
    "relatedRunId": "run_001",
    "author": "user_123"
  }
}
```

**添加标签**

```json theme={null}
{
  "id": "evt_890",
  "ts": 1714064100000,
  "type": "META",
  "metaType": "tag",
  "payload": {
    "tags": ["important", "follow-up"],
    "threadId": "thread_001"
  }
}
```

### 外部系统事件

**分析事件**

```json theme={null}
{
  "id": "evt_901",
  "ts": 1714064200000,
  "type": "META",
  "metaType": "analytics",
  "payload": {
    "event": "conversation_shared",
    "properties": {
      "shareMethod": "link",
      "recipientCount": 3
    }
  }
}
```

**审核标记**

```json theme={null}
{
  "id": "evt_902",
  "ts": 1714064300000,
  "type": "META",
  "metaType": "moderation",
  "payload": {
    "action": "flag",
    "messageId": "msg_999",
    "category": "inappropriate_content",
    "confidence": 0.95
  }
}
```

## 常见元事件类型

应用可以自行定义类型，以下是常见用法。

| MetaType | 说明 | 典型载荷 |
| - | - | - |
| `thumbs_up` | 正面反馈 | `{ messageId, userId }` |
| `thumbs_down` | 负面反馈 | `{ messageId, userId, reason? }` |
| `note` | 用户标注 | `{ text, relatedId?, author }` |
| `tag` | 分类 | `{ tags[], targetId }` |
| `bookmark` | 收藏以便稍后查看 | `{ messageId, userId }` |
| `copy` | 已复制内容 | `{ messageId, content }` |
| `share` | 已分享内容 | `{ messageId, method }` |
| `rating` | 数字评分 | `{ messageId, rating, maxRating }` |

## 应用场景

### 收集用户反馈

记录用户对智能体回复的反应，以改进质量。

### 标注对话

允许用户为重要对话片段添加备注、标签或书签。

### 分析与追踪

记录用户交互和行为，不影响智能体执行。

### 内容审核

标记内容，交由外部审核系统检查。

### 协作功能

允许多人为共享对话添加标注或评论。

### 审计追踪

完整记录包括智能体响应在内的所有交互。

## 实现注意事项

### 客户端 SDK 变更

TypeScript SDK

* 在 `@ag-ui/core` 中新增 `MetaEvent` 类型
* 常用元事件类型的辅助函数
* 元事件过滤与查询工具

Python SDK

* 实现 `MetaEvent` 类
* 常用类型的元事件构建器
* 事件流过滤能力

## 测试策略

* 元事件创建与验证的单元测试
* 混合事件流的集成测试
* 大量元事件下的性能测试
* 载荷校验的安全测试

## 参考资料

* [AG-UI 事件文档](https://docs.ag-ui.com/concepts/events.md)
* [事件溯源](https://martinfowler.com/eaaDev/EventSourcing.html)
* [CQRS 模式](https://martinfowler.com/bliki/CQRS.html)


原文由开发者文档平台 [Mintlify](https://mintlify.com) 构建和托管。
