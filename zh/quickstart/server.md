# 服务器

> 实现兼容 AG-UI 的服务器

# 简介

服务器实现可以**直接从智能体或服务器发送 AG-UI 事件**。如果你要从零构建新智能体，或为智能体能力提供独立服务，这种方式非常合适。

## 何时使用服务器实现

服务器实现支持直接从智能体或服务器发送 AG-UI 事件。若你没有使用智能体框架，或尚未为自己的框架创建协议，建议从这里入手。

服务器实现也适用于以下场景。

* 从零构建**新的智能体框架**
* 需要**充分控制**发送哪些事件及其发送方式
* 将智能体作为**独立 API** 对外提供

## 本教程将构建什么

本指南将创建一个具有以下功能的独立 HTTP 服务器。

1. 接受 AG-UI 协议请求
2. 连接 OpenAI 的 GPT-4o 模型
3. 以 AG-UI 事件流的形式返回响应
4. 处理工具调用和状态管理

现在开始。

## 前置条件

开始前，请确保已具备以下条件。

* [Python](https://www.python.org/downloads/) **3.12 或更高版本**
* 用于管理依赖的 [Poetry](https://python-poetry.org/docs/#installation)
* 一个 **OpenAI API 密钥**

### 1. 提供 OpenAI API 密钥

首先设置 API 密钥。

```bash theme={null}
# Set your OpenAI API key
export OPENAI_API_KEY=your-api-key-here
```

### 2. 安装构建工具

安装以下工具。

```bash theme={null}
brew install protobuf
```

```bash theme={null}
npm i nx
```

```bash theme={null}
curl -fsSL https://get.pnpm.io/install.sh | sh -
```

## 第 1 步　搭建服务器项目骨架

首先克隆仓库。

```bash theme={null}
git clone git@github.com:ag-ui-protocol/ag-ui.git
cd ag-ui
```

复制 server-starter 模板，创建 OpenAI 服务器。

```bash theme={null}
cp -r integrations/server-starter integrations/openai-server
```

### 更新元数据

打开 `integrations/openai-server/package.json`，更新字段以匹配新文件夹。

```json theme={null}
{
  "name": "@ag-ui/openai-server",
  "author": "Your Name <your-email@example.com>",
  "version": "0.0.1",

  ... rest of package.json
}
```

接下来，更新 `integrations/openai-server/src/index.ts` 中的类名。

```ts theme={null}
// Change the name to OpenAIServerAgent to add a minimal middleware for your integration.
// You can use this later on to add configuration etc.
export class OpenAIServerAgent extends HttpAgent {}
```

最后，在 `apps/dojo/src/menu.ts` 中添加集成，将其接入 dojo。

```ts theme={null}
// ...
export const menuIntegrations: MenuIntegrationConfig[] = [
  // ...

  {
    id: "openai-server",
    name: "OpenAI Server",
    features: ["agentic_chat"],
  },
]
```

还要更新 `apps/dojo/src/agents.ts`。

```ts theme={null}
// ...
import { OpenAIServerAgent } from "@ag-ui/openai-server"

export const agentsIntegrations: AgentIntegrationConfig[] = [
  // ...

  {
    id: "openai-server",
    agents: async () => {
      return {
        agentic_chat: new OpenAIServerAgent(),
      }
    },
  },
]
```

## 第 2 步　将包添加到 dojo 依赖

打开 `apps/dojo/package.json`，将 `"@ag-ui/openai-server": "workspace:*"` 添加到 `dependencies` 对象中。

```json theme={null}
{
  "name": "demo-viewer",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "next lint"
  },
  "dependencies": {
    "@ag-ui/agno": "workspace:*",
    "@ag-ui/langgraph": "workspace:*",
    "@ag-ui/mastra": "workspace:*",
    "@ag-ui/middleware-starter": "workspace:*",
    "@ag-ui/server-starter": "workspace:*",
    "@ag-ui/server-starter-all-features": "workspace:*",
    "@ag-ui/vercel-ai-sdk": "workspace:*",
    "@ag-ui/openai-server": "workspace:*"
  }
}
```

## 第 3 步　启动 dojo 和服务器

现在来看看运行效果。先启动 Python 服务器。

```bash theme={null}
cd integrations/openai-server/server/python
poetry install && poetry run dev
```

在另一个终端启动 dojo。

```bash theme={null}
# Install dependencies
pnpm install

# Compile the project and run the dojo
pnpm dev
```

访问 [http://localhost:3000](http://localhost:3000)，在下拉菜单中选择 **OpenAI**。此时占位服务器会回复 **Hello world!**

占位服务器的工作方式如下。

```python theme={null}
# integrations/openai-server/server/python/example_server/__init__.py
@app.post("/")
async def agentic_chat_endpoint(input_data: RunAgentInput, request: Request):
    """Agentic chat endpoint"""
    # Get the accept header from the request
    accept_header = request.headers.get("accept")

    # Create an event encoder to properly format SSE events
    encoder = EventEncoder(accept=accept_header)

    async def event_generator():

        # Send run started event
        yield encoder.encode(
          RunStartedEvent(
            type=EventType.RUN_STARTED,
            thread_id=input_data.thread_id,
            run_id=input_data.run_id
          ),
        )

        message_id = str(uuid.uuid4())

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream"
    )

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
```

我们已经在发送 `RunStartedEvent`，迈出了构建符合 AG-UI 规范端点的第一步。接下来为它加入实际功能。

## 实现基础聊天功能

我们来扩展端点，让它调用 OpenAI API 并以 AG-UI 事件流的形式返回响应。

```python theme={null}
from fastapi import FastAPI, Request
from fastapi.responses import StreamingResponse
from ag_ui.core import (
    RunAgentInput,
    EventType,
    RunStartedEvent,
    RunFinishedEvent,
    TextMessageStartEvent,
    TextMessageContentEvent,
    TextMessageEndEvent
)
from ag_ui.encoder import EventEncoder
import uuid
from openai import OpenAI
import os

app = FastAPI(title="AG-UI Endpoint")

# Initialize OpenAI client
client = OpenAI(api_key=os.getenv("OPENAI_API_KEY"))

@app.post("/")
async def agentic_chat_endpoint(input_data: RunAgentInput, request: Request):
    accept_header = request.headers.get("accept")
    encoder = EventEncoder(accept=accept_header)

    async def event_generator():
        # Send run started event
        yield encoder.encode(
            RunStartedEvent(
                type=EventType.RUN_STARTED,
                thread_id=input_data.thread_id,
                run_id=input_data.run_id
            )
        )

        # Convert AG-UI messages to OpenAI messages format
        openai_messages = []
        for msg in input_data.messages:
            if msg.role in ["user", "system", "assistant"]:
                openai_messages.append({
                    "role": msg.role,
                    "content": msg.content or ""
                })

        # Call OpenAI with streaming enabled
        stream = client.chat.completions.create(
            model="gpt-4o",
            stream=True,
            messages=openai_messages,
        )

        # Generate a message ID for the assistant's response
        message_id = str(uuid.uuid4())

        # Send text message start event
        yield encoder.encode(
            TextMessageStartEvent(
                type=EventType.TEXT_MESSAGE_START,
                message_id=message_id,
                role="assistant"
            )
        )

        # Process the streaming response and send content events
        for chunk in stream:
            if (chunk.choices and
                len(chunk.choices) > 0 and
                chunk.choices[0].delta and
                hasattr(chunk.choices[0].delta, 'content') and
                chunk.choices[0].delta.content):

                content = chunk.choices[0].delta.content
                yield encoder.encode(
                    TextMessageContentEvent(
                        type=EventType.TEXT_MESSAGE_CONTENT,
                        message_id=message_id,
                        delta=content
                    )
                )

        # Send text message end event
        yield encoder.encode(
            TextMessageEndEvent(
                type=EventType.TEXT_MESSAGE_END,
                message_id=message_id
            )
        )

        # Send run finished event
        yield encoder.encode(
            RunFinishedEvent(
                type=EventType.RUN_FINISHED,
                thread_id=input_data.thread_id,
                run_id=input_data.run_id
            )
        )

    return StreamingResponse(
        event_generator(),
        media_type=encoder.get_content_type()
    )
```

## 第 4 步　连接 OpenAI 与 AG-UI

接下来将占位实现改成可以流式返回 OpenAI 生成内容的真正服务器。

### 安装 OpenAI SDK

首先需要安装 OpenAI SDK。

```bash theme={null}
cd integrations/openai-server/server/python
poetry add openai
```

### 回顾 AG-UI

AG-UI 服务器实现端点并发送一系列事件，传达以下信息。

* 生命周期事件（`RUN_STARTED`、`RUN_FINISHED`、`RUN_ERROR`）
* 内容事件（`TEXT_MESSAGE_*`、`TOOL_CALL_*` 等）

### 实现流式服务器

下面将占位服务器改造成真正的 OpenAI 集成。关键变化是连接 OpenAI API，通过 AG-UI 事件流式返回响应，取代写死的“Hello world!”消息。

实现沿用占位服务器的事件流程，加入 OpenAI 客户端初始化，用实际 API 调用替换模拟响应。如果响应中有工具调用，也会一并处理，让服务器能在需要时使用函数。

```python theme={null}
import os
import uuid
import uvicorn
from fastapi import FastAPI, Request
from fastapi.responses import StreamingResponse
from ag_ui.core import (
    RunAgentInput,
    EventType,
    RunStartedEvent,
    RunFinishedEvent,
    RunErrorEvent,
    TextMessageChunkEvent,
    ToolCallChunkEvent,
)
from ag_ui.encoder import EventEncoder
from openai import OpenAI

app = FastAPI(title="AG-UI OpenAI Server")

# Initialize OpenAI client - uses OPENAI_API_KEY from environment
client = OpenAI()

@app.post("/")
async def agentic_chat_endpoint(input_data: RunAgentInput, request: Request):
    """OpenAI agentic chat endpoint"""
    accept_header = request.headers.get("accept")
    encoder = EventEncoder(accept=accept_header)

    async def event_generator():
        try:
            yield encoder.encode(
                RunStartedEvent(
                    type=EventType.RUN_STARTED,
                    thread_id=input_data.thread_id,
                    run_id=input_data.run_id
                )
            )

            # Call OpenAI's API with streaming enabled
            stream = client.chat.completions.create(
                model="gpt-4o",
                stream=True,
                # Convert AG-UI tools format to OpenAI's expected format
                tools=[
                    {
                        "type": "function",
                        "function": {
                            "name": tool.name,
                            "description": tool.description,
                            "parameters": tool.parameters,
                        }
                    }
                    for tool in input_data.tools
                ] if input_data.tools else None,
                # Transform AG-UI messages to OpenAI's message format
                messages=[
                    {
                        "role": message.role,
                        "content": message.content or "",
                        # Include tool calls if this is an assistant message with tools
                        **({"tool_calls": message.tool_calls} if message.role == "assistant" and hasattr(message, 'tool_calls') and message.tool_calls else {}),
                        # Include tool call ID if this is a tool result message
                        **({"tool_call_id": message.tool_call_id} if message.role == "tool" and hasattr(message, 'tool_call_id') else {}),
                    }
                    for message in input_data.messages
                ],
            )

            message_id = str(uuid.uuid4())

            # Stream each chunk from OpenAI's response
            for chunk in stream:
                # Handle text content chunks
                if chunk.choices[0].delta.content:
                    yield encoder.encode(
                        TextMessageChunkEvent(
                            type=EventType.TEXT_MESSAGE_CHUNK,
                            message_id=message_id,
                            delta=chunk.choices[0].delta.content,
                        )
                    )
                # Handle tool call chunks
                elif chunk.choices[0].delta.tool_calls:
                    tool_call = chunk.choices[0].delta.tool_calls[0]

                    yield encoder.encode(
                        ToolCallChunkEvent(
                            type=EventType.TOOL_CALL_CHUNK,
                            tool_call_id=tool_call.id,
                            tool_call_name=tool_call.function.name if tool_call.function else None,
                            parent_message_id=message_id,
                            delta=tool_call.function.arguments if tool_call.function else None,
                        )
                    )

            yield encoder.encode(
                RunFinishedEvent(
                    type=EventType.RUN_FINISHED,
                    thread_id=input_data.thread_id,
                    run_id=input_data.run_id
                )
            )

        except Exception as error:
            yield encoder.encode(
                RunErrorEvent(
                    type=EventType.RUN_ERROR,
                    message=str(error)
                )
            )

    return StreamingResponse(
        event_generator(),
        media_type=encoder.get_content_type()
    )

def main():
    """Run the uvicorn server."""
    port = int(os.getenv("PORT", "8000"))
    uvicorn.run(
        "example_server:app",
        host="0.0.0.0",
        port=port,
        reload=True
    )

if __name__ == "__main__":
    main()
```

### 内部如何运作？

下面分解服务器执行的操作。

1. **准备** 创建 OpenAI 客户端并发送 `RUN_STARTED`
2. **请求** 使用 `stream=True` 将用户消息发送给 `chat.completions`
3. **流式传输** 将各片段作为 `TEXT_MESSAGE_CHUNK` 或 `TOOL_CALL_CHUNK` 转发
4. **结束** 发送 `RUN_FINISHED`（出错时发送 `RUN_ERROR`）

使用以下命令测试端点。

```bash theme={null}
curl -X POST http://localhost:8000/ \
  -H "Content-Type: application/json" \
  -H "Accept: text/event-stream" \
  -d '{
    "threadId": "thread_123",
    "runId": "run_456",
    "state": {},
    "messages": [
      {
        "id": "msg_1",
        "role": "user",
        "content": "Hello, how are you?"
      }
    ],
    "tools": [],
    "context": [],
    "forwardedProps": {}
  }'
```

这个实现提供了一个功能完整的 AG-UI 端点，能够处理消息并实时流式返回响应。

## 第 5 步　与服务器聊天

重新加载 dojo 页面并开始输入。你会看到 GPT-4o 实时逐字输出答案。

[CopilotKit](https://docs.copilotkit.ai) 等工具已支持 AG-UI，并提供即插即用的 React 组件。只需指向服务器端点，即可获得功能完整的聊天界面。

若不想构建界面，可以将服务器作为自定义智能体接入 [OpenBot](https://docs.ag-ui.com/openbot.md)，直接提供给用户使用。

## 分享集成

你是否开发了可供他人复用的自定义服务器？欢迎向社区贡献！

1. 派生一份 [AG-UI 仓库](https://github.com/ag-ui-protocol/ag-ui)
2. 在 `integrations/` 下添加你的包。详情与命名约定见[贡献指南](https://docs.ag-ui.com/development/contributing.md)。
3. 提交拉取请求，说明使用场景和设计决策

如果有问题、需要反馈或希望先验证想法，可以在 [AG-UI GitHub Discussions 讨论区](https://github.com/orgs/ag-ui-protocol/discussions)发起讨论。

你的集成有机会随下一版本发布，帮助整个 AG-UI 生态发展。

## 小结

现在你已经拥有功能完整的 OpenAI AG-UI 服务器和用于测试的本地实验环境。接下来可以继续尝试以下操作。

* 添加工具调用，增强服务器能力
* 将服务器部署到生产环境
* 让其他模型或服务支持 AG-UI

祝开发愉快！


本文档使用开发者文档平台 [Mintlify](https://mintlify.com) 构建并托管。