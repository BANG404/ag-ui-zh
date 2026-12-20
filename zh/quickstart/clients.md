# 构建客户端

> 示例教程：使用 AG-UI 和 Mastra 从零构建命令行对话智能体

# 简介

实现客户端可以让你**利用 AG-UI 的事件驱动协议构建对话应用**。这种方式为用户与 AI 智能体提供直接的交互界面，展示如何直接使用 AG-UI 协议。

客户端可以有多种形态。AG-UI 描述事件流，不限定渲染目标，因此任何能消费事件并呈现给用户的程序都可以是客户端，例如 Web 应用、下文构建的终端客户端、移动应用，以及 Slack 或 Microsoft Teams 等聊天平台。[Channels SDK](https://github.com/CopilotKit/channels-sdk) 是面向聊天平台的一种实现，[OpenTag](https://github.com/CopilotKit/OpenTag) 则是具体示例。

## 何时自行实现客户端

如果想探索或试验 AG-UI 协议，可以自己构建客户端。生产环境建议使用 [CopilotKit](https://copilotkit.ai) 等功能齐全的客户端将智能体集成进应用，或使用 [OpenBot](https://docs.ag-ui.com/openbot.md) 提供的现成智能体工作区。

## 本教程将构建什么

本指南将创建一个具有以下功能的命令行客户端。

1. 使用 `@ag-ui/mastra` 提供的 `MastraAgent`
2. 连接 OpenAI 的 GPT-4o 模型
3. 实现查询天气的实用工具
4. 在终端中提供交互式聊天界面

现在开始。

## 前置条件

开始前，请确保已具备以下条件。

* [Node.js](https://nodejs.org/) **22.13.0 或更高版本**
* 一个 **OpenAI API 密钥**
* [pnpm](https://pnpm.io/) 包管理器

### 1. 提供 OpenAI API 密钥

首先设置 API 密钥。

```bash theme={null}
# Set your OpenAI API key
export OPENAI_API_KEY=your-api-key-here
```

### 2. 安装 pnpm

若尚未安装 pnpm，请执行以下命令。

```bash theme={null}
# Install pnpm
npm install -g pnpm
```

## 第 1 步　初始化项目

为 AG-UI 客户端创建新目录。

```bash theme={null}
mkdir my-ag-ui-client
cd my-ag-ui-client
```

初始化一个新的 Node.js 项目。

```bash theme={null}
pnpm init
```

### 配置 TypeScript 和基础设置

安装 TypeScript 和必要的开发依赖。

```bash theme={null}
pnpm add -D typescript @types/node tsx
```

创建 `tsconfig.json` 文件。

```json theme={null}
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "commonjs",
    "lib": ["ES2022"],
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

更新 `package.json` 中的脚本。

```json theme={null}
{
  "scripts": {
    "start": "tsx src/index.ts",
    "dev": "tsx --watch src/index.ts",
    "build": "tsc",
    "clean": "rm -rf dist"
  }
}
```

## 第 2 步　安装 AG-UI 和依赖

安装 AG-UI 核心包与依赖。

```bash theme={null}
# Core AG-UI packages
pnpm add @ag-ui/client @ag-ui/core @ag-ui/mastra

# Mastra ecosystem packages
pnpm add @mastra/core @mastra/memory @mastra/libsql

# Mastra peer dependencies
pnpm add zod
```

## 第 3 步　创建智能体

接下来创建一个基础对话智能体。新建 `src/agent.ts`。

```typescript theme={null}
import { Agent } from "@mastra/core/agent"
import { MastraAgent } from "@ag-ui/mastra"
import { Memory } from "@mastra/memory"
import { LibSQLStore } from "@mastra/libsql"

export const agent = new MastraAgent({
  resourceId: "cliExample",
  agent: new Agent({
    id: "ag-ui-assistant",
    name: "AG-UI Assistant",
    instructions: `
      You are a helpful AI assistant. Be friendly, conversational, and helpful.
      Answer questions to the best of your ability and engage in natural conversation.
    `,
    model: "openai/gpt-4o",
    memory: new Memory({
      storage: new LibSQLStore({
        id: "storage-memory",
        url: "file:./assistant.db",
      }),
    }),
  }),
  threadId: "main-conversation",
})
```

### 智能体内部做了什么？

1. **MastraAgent** 使用 AG-UI 协议适配器包装 Mastra 智能体
2. **模型配置** 选用 OpenAI 的 GPT-4o 获取高质量回复
3. **记忆设置** 使用 LibSQL 配置持久化记忆，保存对话上下文
4. **指令** 为智能体提供基本指南，引导其进行有帮助的对话

## 第 4 步　创建命令行界面

接下来创建交互式聊天界面。新建 `src/index.ts`。

```typescript theme={null}
import * as readline from "readline"
import { agent } from "./agent"
import { randomUUID } from "@ag-ui/client"

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
})

async function chatLoop() {
  console.log("🤖 AG-UI Assistant started!")
  console.log("Type your messages and press Enter. Press Ctrl+D to quit.\n")

  return new Promise<void>((resolve) => {
    const promptUser = () => {
      rl.question("> ", async (input) => {
        if (input.trim() === "") {
          promptUser()
          return
        }
        console.log("")

        // Pause input while processing
        rl.pause()

        // Add user message to conversation
        agent.messages.push({
          id: randomUUID(),
          role: "user",
          content: input.trim(),
        })

        try {
          // Run the agent with event handlers
          await agent.runAgent(
            {}, // No additional configuration needed
            {
              onTextMessageStartEvent() {
                process.stdout.write("🤖 Assistant: ")
              },
              onTextMessageContentEvent({ event }) {
                process.stdout.write(event.delta)
              },
              onTextMessageEndEvent() {
                console.log("\n")
              },
            }
          )
        } catch (error) {
          console.error("❌ Error:", error)
        }

        // Resume input
        rl.resume()
        promptUser()
      })
    }

    // Handle Ctrl+D to quit
    rl.on("close", () => {
      console.log("\n👋 Thanks for using AG-UI Assistant!")
      resolve()
    })

    promptUser()
  })
}

async function main() {
  await chatLoop()
}

main().catch(console.error)
```

### 命令行界面如何工作？

1. **Readline 接口** 创建交互式提示符，等待用户输入
2. **消息管理** 将用户的每次输入加入智能体的对话历史
3. **事件处理** 监听 AG-UI 事件以提供实时反馈
4. **流式展示** 在智能体生成回复时同步展示内容

## 第 5 步　测试助手

运行刚刚创建的 AG-UI 客户端。

```bash theme={null}
pnpm dev
```

你应该会看到以下内容。

```
🤖 AG-UI Assistant started!
Type your messages and press Enter. Press Ctrl+D to quit.

>
```

可以试着问以下问题。

* “你好！最近怎么样？”
* “你能帮我做些什么？”
* “讲个笑话吧。”
* “用通俗的话解释一下量子计算。”

你将看到智能体实时流式输出回复文本。

## 第 6 步　理解 AG-UI 事件流

我们逐步看看发送一条消息时发生了什么。

1. **用户输入** 键入问题并按回车键
2. **添加消息** 将输入加入对话历史
3. **智能体处理** 智能体分析请求并组织回复
4. **生成回复** 智能体以流式方式返回回复
5. **流式输出** 回复逐字呈现在你眼前

### 客户端处理的事件类型如下。

* `onTextMessageStartEvent` 表示智能体开始回复
* `onTextMessageContentEvent` 表示回复的各个片段
* `onTextMessageEndEvent` 表示回复已完成

## 第 7 步　添加工具功能

聊天界面已经可以使用了。现在来创建工具，为它增添实际功能。我们从天气工具开始。

### 创建第一个工具

我们将创建一个供智能体使用的天气工具。先创建目录结构。

```bash theme={null}
mkdir -p src/tools
```

创建 `src/tools/weather.tool.ts`。

```typescript theme={null}
import { createTool } from "@mastra/core/tools"
import { z } from "zod"

interface GeocodingResponse {
  results: {
    latitude: number
    longitude: number
    name: string
  }[]
}

interface WeatherResponse {
  current: {
    time: string
    temperature_2m: number
    apparent_temperature: number
    relative_humidity_2m: number
    wind_speed_10m: number
    wind_gusts_10m: number
    weather_code: number
  }
}

export const weatherTool = createTool({
  id: "get-weather",
  description: "Get current weather for a location",
  inputSchema: z.object({
    location: z.string().describe("City name"),
  }),
  outputSchema: z.object({
    temperature: z.number(),
    feelsLike: z.number(),
    humidity: z.number(),
    windSpeed: z.number(),
    windGust: z.number(),
    conditions: z.string(),
    location: z.string(),
  }),
  execute: async (inputData) => {
    return await getWeather(inputData.location)
  },
})

const getWeather = async (location: string) => {
  const geocodingUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
    location
  )}&count=1`
  const geocodingResponse = await fetch(geocodingUrl)
  const geocodingData = (await geocodingResponse.json()) as GeocodingResponse

  if (!geocodingData.results?.[0]) {
    throw new Error(`Location '${location}' not found`)
  }

  const { latitude, longitude, name } = geocodingData.results[0]

  const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,wind_gusts_10m,weather_code`

  const response = await fetch(weatherUrl)
  const data = (await response.json()) as WeatherResponse

  return {
    temperature: data.current.temperature_2m,
    feelsLike: data.current.apparent_temperature,
    humidity: data.current.relative_humidity_2m,
    windSpeed: data.current.wind_speed_10m,
    windGust: data.current.wind_gusts_10m,
    conditions: getWeatherCondition(data.current.weather_code),
    location: name,
  }
}

function getWeatherCondition(code: number): string {
  const conditions: Record<number, string> = {
    0: "Clear sky",
    1: "Mainly clear",
    2: "Partly cloudy",
    3: "Overcast",
    45: "Foggy",
    48: "Depositing rime fog",
    51: "Light drizzle",
    53: "Moderate drizzle",
    55: "Dense drizzle",
    56: "Light freezing drizzle",
    57: "Dense freezing drizzle",
    61: "Slight rain",
    63: "Moderate rain",
    65: "Heavy rain",
    66: "Light freezing rain",
    67: "Heavy freezing rain",
    71: "Slight snow fall",
    73: "Moderate snow fall",
    75: "Heavy snow fall",
    77: "Snow grains",
    80: "Slight rain showers",
    81: "Moderate rain showers",
    82: "Violent rain showers",
    85: "Slight snow showers",
    86: "Heavy snow showers",
    95: "Thunderstorm",
    96: "Thunderstorm with slight hail",
    99: "Thunderstorm with heavy hail",
  }
  return conditions[code] || "Unknown"
}
```

### 天气工具如何工作？

1. **工具定义** 使用 Mastra 的 `createTool` 定义工具接口
2. **输入模式** 指定工具接受表示地点的字符串
3. **输出模式** 定义返回的天气数据结构
4. **API 集成** 从 Open-Meteo 的免费天气 API 获取数据
5. **数据处理** 将天气代码转换为易读的天气描述

### 更新智能体

修改 `src/agent.ts`，让智能体能够使用天气工具。

```typescript theme={null}
import { weatherTool } from "./tools/weather.tool" // <--- Import the tool

export const agent = new MastraAgent({
  agent: new Agent({
    // ...

    tools: { weatherTool }, // <--- Add the tool to the agent

    // ...
  }),
  threadId: "main-conversation",
})
```

### 更新命令行客户端以处理工具

更新 `src/index.ts` 中的命令行界面，使其能处理工具事件。

```typescript theme={null}
// Add these new event handlers to your agent.runAgent call:
await agent.runAgent(
  {}, // No additional configuration needed
  {
    // ... existing event handlers ...

    onToolCallStartEvent({ event }) {
      console.log("🔧 Tool call:", event.toolCallName)
    },
    onToolCallArgsEvent({ event }) {
      process.stdout.write(event.delta)
    },
    onToolCallEndEvent() {
      console.log("")
    },
    onToolCallResultEvent({ event }) {
      if (event.content) {
        console.log("🔍 Tool call result:", event.content)
      }
    },
  }
)
```

### 测试天气工具

现在重新启动应用，试着询问天气。

```bash theme={null}
pnpm dev
```

可以试试以下问题。

* “伦敦天气怎么样？”
* “东京今天天气怎么样？”
* “西雅图在下雨吗？”

你将看到智能体调用天气工具获取真实数据并详细回答。

## 第 8 步　添加更多功能

### 创建浏览器工具

接下来添加网页浏览功能。首先安装 `open` 包。

```bash theme={null}
pnpm add open
```

创建 `src/tools/browser.tool.ts`。

```typescript theme={null}
import { createTool } from "@mastra/core/tools"
import { z } from "zod"
import { open } from "open"

export const browserTool = createTool({
  id: "open-browser",
  description: "Open a URL in the default web browser",
  inputSchema: z.object({
    url: z.url().describe("The URL to open"),
  }),
  outputSchema: z.object({
    success: z.boolean(),
    message: z.string(),
  }),
  execute: async (inputData) => {
    try {
      await open(inputData.url)
      return {
        success: true,
        message: `Opened ${inputData.url} in your default browser`,
      }
    } catch (error) {
      return {
        success: false,
        message: `Failed to open browser: ${error}`,
      }
    }
  },
})
```

### 让智能体同时使用两个工具

更新 `src/agent.ts`，加入这两个工具。

```typescript theme={null}
import { Agent } from "@mastra/core/agent"
import { MastraAgent } from "@ag-ui/mastra"
import { Memory } from "@mastra/memory"
import { LibSQLStore } from "@mastra/libsql"
import { weatherTool } from "./tools/weather.tool"
import { browserTool } from "./tools/browser.tool"

export const agent = new MastraAgent({
  resourceId: "cliExample",
  agent: new Agent({
    id: "ag-ui-assistant",
    name: "AG-UI Assistant",
    instructions: `
      You are a helpful assistant with weather and web browsing capabilities.

      For weather queries:
      - Always ask for a location if none is provided
      - Use the weatherTool to fetch current weather data

      For web browsing:
      - Always use full URLs (e.g., "https://www.google.com")
      - Use the browserTool to open web pages

      Be friendly and helpful in all interactions!
    `,
    model: "openai/gpt-4o",
    tools: { weatherTool, browserTool }, // Add both tools
    memory: new Memory({
      storage: new LibSQLStore({
        id: "storage-memory",
        url: "file:./assistant.db",
      }),
    }),
  }),
  threadId: "main-conversation",
})
```

现在可以让助手打开网站，例如“帮我打开 Google”或“给我看看天气网站”。

## 第 9 步　部署客户端

### 构建客户端

构建生产版本。

```bash theme={null}
pnpm build
```

### 创建启动脚本

将以下内容添加到 `package.json`。

```json theme={null}
{
  "bin": {
    "weather-assistant": "./dist/index.js"
  }
}
```

为构建后的 `dist/index.js` 添加 shebang 行。

```javascript theme={null}
#!/usr/bin/env node
// ... rest of your compiled code
```

赋予文件执行权限。

```bash theme={null}
chmod +x dist/index.js
```

### 创建全局链接

全局安装命令行客户端。

```bash theme={null}
pnpm link --global
```

现在可以在任何目录运行 `weather-assistant`。

## 扩展客户端

AG-UI 客户端已经具备良好的基础，可从以下方向继续完善。

### 添加更多工具

* **计算器工具** 用于数学运算
* **文件系统工具** 用于读写文件
* **API 工具** 用于连接其他服务
* **数据库工具** 用于查询数据

### 改进界面

* **丰富格式** 使用 `chalk` 等库实现彩色输出
* **进度指示器** 在长时间操作中展示加载状态
* **配置文件** 允许用户自定义设置
* **命令行参数** 支持多种模式和选项

### 添加持久化功能

* **对话历史** 保存和恢复聊天会话
* **用户偏好** 记住用户设置
* **工具结果缓存** 缓存开销较大的 API 调用结果

## 分享客户端

做出了实用的功能？不妨分享给社区。

1. **开放源码** 在 GitHub 上发布代码
2. **发布到 npm** 让其他人可以通过 `npm install` 安装
3. **编写文档** 帮助其他人理解和扩展你的工作
4. **参与讨论** 在 [AG-UI GitHub Discussions](https://github.com/orgs/ag-ui-protocol/discussions) 分享经验

## 小结

你已经从零构建了一个完整的 AG-UI 客户端。天气助手展示了以下核心概念。

* 支持实时流式传输的**事件驱动架构**
* 提供实用功能的**工具集成**
* 保留上下文的**对话记忆**
* 便于用户参与的**交互式命令行界面**

你可以在此基础上继续扩展客户端，支持从简单命令行工具到复杂对话应用的各种场景。AG-UI 协议提供了基础，接下来就看你的创意了。

祝开发愉快！🚀


本文档使用开发者文档平台 [Mintlify](https://mintlify.com) 构建并托管。