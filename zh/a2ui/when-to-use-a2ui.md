# 何时使用 A2UI

> A2UI 与 MCP Apps、Vercel AI SDK 和 json-render 的对比，以及何时使用它们。

规范 URL：https://a2ui.org/when-to-use-a2ui/

A2UI 是一个用于智能体驱动界面的开放协议。智能体发送布局数据，应用则使用自身的原生组件在 Web、Flutter、SwiftUI 和 Jetpack Compose 上渲染这些数据。

## 我应该在什么时候使用 A2UI？

- 你的应用应当使用一个理解用户和你的领域的智能体，让界面适配多种用户旅程。
- 界面必须与你的设计系统、无障碍和主题完全一致，而不是看起来像一个嵌入的页面。
- 你希望从同一个智能体面向多个平台：Web、移动端、桌面端、电视或可穿戴设备。
- 界面来自远程、第三方或不受信任的智能体或 MCP 服务器，且该智能体或服务器不得向你的应用发送代码。

A2UI 要么从底层组件动态构建界面，要么从预定义模板构建界面。权衡之处在于：你无法将任意 HTML 或 JavaScript 直接放入应用中。

## A2UI 如何比较？

|                            | A2UI                                                   | MCP Apps                                   | Vercel AI SDK（生成式 UI）              | json-render                                                       |
| -------------------------- | ------------------------------------------------------ | ------------------------------------------ | ------------------------------------------ | ----------------------------------------------------------------- |
| 智能体发送的内容       | 布局数据：来自你的目录的组件，加上数据   | 指向预构建 HTML 应用的链接（`ui://`）   | 工具调用，其结果由你的代码渲染 | 由你的目录中的组件构建的 JSON 规范                 |
| 由谁渲染            | 你的应用，使用原生组件                       | 宿主，在沙箱化的 iframe 或 webview 中 | 你的 React（或 Vue、Svelte、Angular）代码  | json-render 渲染器                                             |
| 平台                  | React、Angular、Lit、Flutter、SwiftUI、Jetpack Compose | MCP Apps 宿主中的 Web（iframe 或 webview）  | JavaScript Web 框架                  | React、Vue、Svelte、Solid、React Native，以及 PDF、电子邮件和视频 |
| 运行第三方代码      | 否                                                     | 是，沙箱化                             | 否（你自己的代码）                         | 否                                                                |
| 匹配你的设计系统 | 完全匹配，通过你的目录                          | 否，服务器掌控外观               | 是，在你自己的组件中                | 是，通过你的目录（或预构建的目录，例如 shadcn）       |
| 开放协议              | 是（Apache 2.0，带版本的规范）                       | 是（MCP 扩展）                        | 库，而非线路协议               | 库，而非线路协议                                      |

## A2UI 与 MCP Apps 有何不同？

MCP Apps 将本质上任意的第三方 Web 应用嵌入 iframe 或 webview 中。你需要承担 Web 的代价（更高的延迟、更多的内存占用、更大的网络负载、移动端更低的界面保真度），作为回报，你获得了整个 Web 生态系统。智能体位于 MCP App 之外，在宿主应用中。

使用 A2UI 时，智能体或宿主应用会在你设定的护栏内以原生方式构建界面。延迟、内存占用和负载都很小，并且界面与你的设计系统相匹配。

两者可以协同工作。参见 [MCP 概览](/guides/mcp-overview/)：你可以将 MCP Apps 嵌入 A2UI 界面中，在 MCP Apps 宿主内渲染 A2UI，或从 MCP 服务器提供 A2UI 布局。

## A2UI 与 Vercel AI SDK 有何不同？

Vercel AI SDK 是一个用于调用模型、流式传输和工具调用的 TypeScript 工具包。其生成式 UI 会在 JavaScript Web 框架中将工具结果渲染为你自己的组件。A2UI 是一种 UI 协议：同一个智能体输出可以在 Web 和移动端原生渲染，并跨越信任边界。

两者并不互斥。你可以使用 AI SDK 调用模型，并使用 A2UI 描述 UI。参见[如何将 A2UI 集成到智能体中](/guides/agent-integration/)。

## A2UI 与 json-render 有何不同？

json-render（Vercel Labs）与 A2UI 最为接近：模型根据你定义的目录中的组件生成 JSON 规范，json-render 将其流式传输到 JavaScript 渲染器（如 React、React Native、PDF 和电子邮件）。区别在于：A2UI 是一个开放的、带版本控制的协议，支持增量更新（`updateComponents`、`updateDataModel`），并且除了 Web 之外，还提供面向 Flutter、SwiftUI 和 Jetpack Compose 的原生渲染器；它专为远程和多智能体场景设计，在这些场景中界面会跨越信任边界。

## 我可以在没有做出决定的情况下开始吗？

可以。从[快速入门](/quickstart/)开始。智能体可以使用 `npx skills add a2ui-project/a2ui` 加载官方技能，或阅读 [llms.txt](https://a2ui.org/llms.txt)。
