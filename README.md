# JobCopilot-AI — BOSS 直聘 AI 简历助手

[![License](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Platform](https://img.shields.io/badge/Platform-Edge%20%7C%20Chrome-brightgreen.svg)](https://www.microsoft.com/edge)
[![Manifest V3](https://img.shields.io/badge/Manifest-V3-orange.svg)](https://developer.chrome.com/docs/extensions/mv3/)
[![AI](https://img.shields.io/badge/AI-DeepSeek%20%7C%20Kimi%20%7C%20OpenAI-purple.svg)](https://platform.deepseek.com/)

浏览器扩展，为 BOSS 直聘求职场景提供 AI 简历优化、JD 匹配分析与 AI 面试话术生成，Manifest V3，基于 DeepSeek / Kimi / OpenAI 兼容接口。

## 一句话定位

BOSS 直聘 AI 简历助手 — 浏览器扩展 (Manifest V3) + DeepSeek/Kimi/OpenAI；AI 简历优化、JD 匹配、面试话术生成。

## 状态

- 浏览器扩展，Manifest V3
- 支持 Edge / Chrome
- AI 提供商：DeepSeek、Kimi、通义千问、OpenAI 兼容接口

## 亮点/特性

- 简历优化：AI 分析当前简历，给出修改建议与改写文案
- JD 匹配：读取职位描述，匹配简历关键词，输出匹配度与缺项
- 面试话术：根据 JD 生成面试问题与参考回答
- 投递记录：查看已投递职位，记录跟进状态
- 应用拦截：拦截干扰性元素，聚焦核心求职流程
- 多 AI 提供商：可在扩展设置中切换 DeepSeek / Kimi / 通义千问 / OpenAI 兼容端点
- 隐私优先：仅向用户配置的 AI 端点发送数据，不上传到第三方服务器

## 技术栈

| 层 | 技术 | 用途 |
|---|---|---|
| 扩展 | Chrome Extension Manifest V3 | 浏览器扩展框架 |
| 语言 | JavaScript | 扩展逻辑 |
| AI | DeepSeek / Kimi / 通义千问 / OpenAI 兼容 | 简历优化、JD 匹配、话术生成 |
| 存储 | Chrome storage API | 本地配置与投递记录 |

## 目录结构

```
JobCopilot-AI/
├── manifest.json          # 扩展清单 (Manifest V3)
├── LICENSE                # MIT 许可证
├── 安装说明.txt           # 本地安装步骤
├── docs/                  # 架构图与使用文档
├── icons/                 # 扩展图标
└── src/
    ├── background.js      # Service Worker，AI 调度与消息中转
    ├── content-search.js  # 页面内容抓取与关键词提取
    ├── content-chat.js    # 聊天面板注入与页面交互
    ├── selectors.js       # DOM 选择器封装
    └── sidepanel.*        # 侧边栏界面（检视/对话/设置）
```

## 快速开始

### 安装扩展

1. 从 GitHub 页面点击 **Code → Download ZIP**，或 `git clone` 本仓库
2. 解压到本地文件夹
3. Edge：打开 `edge://extensions`；Chrome：打开 `chrome://extensions`
4. 开启 **开发者模式**
5. 点击 **加载已解压的扩展程序**，选择本仓库目录
6. 扩展图标出现在浏览器工具栏，点击即可使用

### 配置 AI

1. 点击扩展图标打开侧边栏
2. 进入 **设置**
3. 选择 AI 提供商（DeepSeek / Kimi / 通义千问 / OpenAI 兼容）
4. 填入 API Key（可在 [DeepSeek 平台](https://platform.deepseek.com/) 获取）
5. 设置 API Base URL 与模型名，保存

### 使用流程

1. 在 BOSS 直聘网页打开简历或职位详情页
2. 点击扩展图标，选择功能（简历优化 / JD 匹配 / 面试话术）
3. AI 生成结果后，复制或直接应用到页面

## 使用/API 示例

扩展为前端注入脚本，无独立后端 API。AI 请求直接从浏览器发送到用户配置的兼容端点：

- 简历优化：发送简历文本，返回改写建议
- JD 匹配：发送 JD 与简历，返回匹配度与缺项分析
- 面试话术：发送 JD，返回面试问题与参考回答

## 测试与质量门禁

- 扩展逻辑为纯前端 JavaScript，无构建步骤，无单元测试框架
- 手动验证：在 Edge / Chrome 中加载已解压扩展，核对各功能在 BOSS 直聘页面的表现
- CI 工作流暂未配置（该仓库无 GitHub Actions 工作流）

## 设计取舍与已知限制

- **Manifest V3**：采用 Service Worker 而后台页面，符合 Chrome 最新扩展规范
- **无后端**：AI 请求直连用户配置端点，数据不经本人服务器，隐私更好，但用户需自备 API Key
- **仅支持 BOSS 直聘**：选择器针对 BOSS 直聘 DOM 结构，其他招聘网站需重写 selectors.js
- **无自动化投递**：只提供辅助信息，不自动点击投递按钮，避免触发平台风控

## License

[MIT](./LICENSE) © 2026 xxinjie21
