# 状态管理

> 了解 AG-UI 如何在智能体与前端之间同步状态

# 状态管理

状态管理是 AG-UI 协议的核心功能，让智能体与前端应用实时同步。AG-UI 提供高效的状态共享和更新机制，为 AI 智能体与用户之间的顺畅协作打下基础。

## 共享状态架构

在 AG-UI 中，状态是具有以下特征的结构化数据对象。

1. 在与智能体的多次交互之间持续保留
2. 智能体和前端均可访问
3. 随着交互推进而实时更新
4. 为双方的决策提供上下文

这种共享状态架构建立了一条双向通信通道。

* 智能体可以查看应用当前状态，做出有依据的决策
* 前端可以观察智能体内部状态的变化并做出响应
* 双方都能修改状态，形成协同工作流

## 状态同步方式

AG-UI 提供两种互补的状态同步方式。

### 状态快照

`STATE_SNAPSHOT` 事件提供智能体当前状态的完整表示。

```typescript theme={null}
interface StateSnapshotEvent {
  type: EventType.STATE_SNAPSHOT
  snapshot: any // Complete state object
}
```

快照通常用于以下场景。

* 交互开始时建立初始状态
* 连接中断后确保状态同步
* 状态发生重大变化，需要完整刷新
* 为后续增量更新建立新基线

前端收到 `STATE_SNAPSHOT` 事件后，应使用快照内容整体替换现有状态模型。

### 状态增量

`STATE_DELTA` 事件使用 JSON Patch 格式（RFC 6902）增量更新状态。

```typescript theme={null}
interface StateDeltaEvent {
  type: EventType.STATE_DELTA
  delta: JsonPatchOperation[] // Array of JSON Patch operations
}
```

增量只发送变化的部分，节省带宽，特别适用于以下场景。

* 流式交互期间频繁出现的小幅更新
* 大部分属性保持不变的大型状态对象
* 高频更新，逐次发送完整快照效率过低

## JSON Patch 格式

AG-UI 使用 JSON Patch 格式（RFC 6902）描述状态增量。该格式定义了表示 JSON 文档变更的标准方式。

```typescript theme={null}
interface JsonPatchOperation {
  op: "add" | "remove" | "replace" | "move" | "copy" | "test"
  path: string // JSON Pointer (RFC 6901) to the target location
  value?: any // The value to apply (for add, replace)
  from?: string // Source path (for move, copy)
}
```

常用操作包括以下几种。

1. **add** 向对象或数组添加值

   ```json theme={null}
   { "op": "add", "path": "/user/preferences", "value": { "theme": "dark" } }
   ```

2. **replace** 替换值

   ```json theme={null}
   { "op": "replace", "path": "/conversation_state", "value": "paused" }
   ```

3. **remove** 删除值

   ```json theme={null}
   { "op": "remove", "path": "/temporary_data" }
   ```

4. **move** 将值从一个位置移动到另一个位置
   ```json theme={null}
   { "op": "move", "path": "/completed_items", "from": "/pending_items/0" }
   ```

前端应按顺序应用补丁，确保状态准确。若应用补丁后发现不一致，前端可请求新的 `STATE_SNAPSHOT`。

## AG-UI 中的状态处理

AG-UI 的实现使用 `fast-json-patch` 库应用状态增量。

```typescript theme={null}
case EventType.STATE_DELTA: {
  const { delta } = event as StateDeltaEvent;

  try {
    // Apply the JSON Patch operations to the current state without mutating the original
    const result = applyPatch(state, delta, true, false);
    state = result.newDocument;
    return emitUpdate({ state });
  } catch (error: unknown) {
    console.warn(
      `Failed to apply state patch:\n` +
      `Current state: ${JSON.stringify(state, null, 2)}\n` +
      `Patch operations: ${JSON.stringify(delta, null, 2)}\n` +
      `Error: ${errorMessage}`
    );
    return emitNoUpdate();
  }
}
```

这一实现保证以下几点。

* 补丁以原子方式应用，要么全部生效，要么全部不生效
* 应用补丁的过程不会修改原始状态
* 能够捕获并妥善处理错误

## 人机协作

共享状态系统是 AG-UI 人机协作工作流的基础，可支持以下功能。

1. **实时可见**。用户可以观察智能体的思考过程和当前状态
2. **感知上下文**。智能体可以获取用户操作、偏好和应用状态
3. **协同决策**。人和 AI 都能参与状态的持续更新
4. **反馈循环**。人可以通过修改状态属性来纠正或引导智能体

例如，智能体可以将拟议操作写入状态。

```json theme={null}
{
  "proposal": {
    "action": "send_email",
    "recipient": "client@example.com",
    "content": "Draft email content..."
  }
}
```

前端可以向用户展示该提议，用户在执行前可选择批准、拒绝或修改。

## CopilotKit 的实现

[CopilotKit](https://docs.copilotkit.ai) 是常用的 AI 助手开发框架，通过其“共享状态”功能使用 AG-UI 的状态管理系统，实现智能体（尤其是 LangGraph 智能体）与前端应用之间的双向状态同步。

CopilotKit 的共享状态系统通过以下方式实现。

```jsx theme={null}
// In the frontend React application
const { state: agentState, setState: setAgentState } = useCoAgent({
  name: "agent",
  initialState: { someProperty: "initialValue" },
})
```

此钩子与智能体状态建立实时连接，支持以下功能。

1. 在前端读取智能体的当前状态
2. 从前端更新智能体的状态
3. 根据智能体状态渲染界面组件

在后端，LangGraph 智能体可以通过以下方式发送状态更新。

```python theme={null}
# In the LangGraph agent
async def tool_node(self, state: ResearchState, config: RunnableConfig):
    # Update state with new information
    tool_state = {
        "title": new_state.get("title", ""),
        "outline": new_state.get("outline", {}),
        "sections": new_state.get("sections", []),
        # Other state properties...
    }

    # Emit updated state to frontend
    await copilotkit_emit_state(config, tool_state)

    return tool_state
```

这些更新通过 AG-UI 的状态快照与增量机制传输，使智能体和前端共享同一上下文。

## 最佳实践

在 AG-UI 中实现状态管理时，请遵循以下建议。

1. **合理使用快照**。只在需要建立基线时发送完整快照。
2. **增量变更优先使用增量事件**。对小幅状态更新使用增量，尽量减少传输量。
3. **合理设计状态结构**。让状态对象支持局部更新，尽量降低补丁复杂度。
4. **处理状态冲突**。制定策略，解决智能体与前端更新之间的冲突。
5. **提供错误恢复机制**。发现不一致时应能重新同步状态。
6. **考虑安全影响**。避免将敏感信息存入共享状态。

## 小结

AG-UI 的状态管理系统为人和 AI 智能体共同工作的协作应用提供基础。AG-UI 通过快照和 JSON Patch 增量高效同步前后端状态，让复杂的人机协作工作流得以结合人的直觉与 AI 的能力。

CopilotKit 等框架的实现表明，这种共享状态方式可以带来比全自主系统或传统用户界面更高效的协作体验。


本文档使用开发者文档平台 [Mintlify](https://mintlify.com) 构建并托管。