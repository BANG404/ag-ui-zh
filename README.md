# AG-UI 中文文档

[在线阅读](https://bang404.github.io/ag-ui-zh/) · [快速入门](https://bang404.github.io/ag-ui-zh/#/quickstart/introduction)

下载仓库并解压后，用浏览器打开 [index.html](index.html) 即可离线阅读，无需安装依赖。按 / 搜索中英文正文、包名和路径。右上角可切换英文原文或访问官网。外部链接需要联网。

这份非官方简体中文译本收录 [AG-UI 官方文档](https://docs.ag-ui.com/) 和 [A2UI 官方文档](https://a2ui.org/) 的中文译文。收录官方索引与站点地图中的 116 页，以及集成清单链接的 Omnara 快速入门，AG-UI 共 117 页，A2UI 新增 46 页，合计 163 页。1.0 正式规范与 1.1 工作草案分开列出。代码、命令、API 标识符和媒体沿用原文。图表中的英文标签随原始 Mermaid 示例保留。

- [zh](zh/) 和 [en](en/) 分别保存译文和原文。Markdown 中保留原始链接，阅读站将站内链接映射到本地页面。
- [assets](assets/) 包含离线资源、两版 JSON Schema 以及生成的中英文页面。
- 官网 JavaScript SDK 的 @ag-ui/encoder 与 @ag-ui/proto 仅提供标题。阅读站为这两页增加了说明。
- 官网推理草案旧地址返回 404，本地版转到当前推理概念页。订阅者文档中两个已失效的锚点分别指向状态变更处理器和添加订阅者章节。
- 用于导入 Cursor 的 full.txt 是官网提供的英文导出文件，覆盖范围小于本站逐页收录的内容。
- 本译本由 AI 翻译，经过程序校验，未逐句人工审校。协议实现请同时核对英文规范和对应版本的 JSON Schema。

## 维护

编辑 zh 或 en 下的 Markdown 后，在项目目录运行 `bun install` 和 `bun run build.ts`。运行 `python audit.py` 比对代码块、标题数及链接目标。安装 Chrome 后可使用 `node test.cjs` 和 `node diagram.cjs` 检查浏览器交互与图表。

原项目许可见 [LICENSE-AG-UI.txt](LICENSE-AG-UI.txt)。


