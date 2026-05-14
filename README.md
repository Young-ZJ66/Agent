# 智能文档生成 Agent

🤖 一个基于 OpenClaw 设计理念的 AI Agent 系统，能够自动分析代码并生成专业技术文档。

## ✨ 核心特性

- **🔍 智能代码分析** - 自动识别函数、类、接口等代码结构
- **📝 自动文档生成** - 生成 API 文档、部署指南、README 等多种文档类型
- **🤖 多轮对话** - 支持持续的对话和上下文理解
- **✅ 文档审核** - 自动评估文档质量并提供改进建议
- **⚡ 高效批处理** - 支持批量分析和文档生成

## 🚀 快速开始

### 前置要求

- Node.js >= 16.0
- npm >= 8.0
- AI API Key（DeepSeek/OpenAI 或任意 OpenAI 兼容接口）

### 安装步骤

#### 1. 克隆或下载项目

```bash
# 进入已下载的项目目录
cd /path/to/your/project
```

#### 2. 安装依赖

```bash
npm install
```

#### 3. 配置

```bash
# 复制示例配置
cp .env.example .env

# 编辑 .env，填入你的配置
API_KEY=your_api_key_here
BASE_URL=https://api.deepseek.com   # 任意 OpenAI 兼容接口
MODEL=deepseek-v4-flash             # 你的模型名
```

#### 4. 构建项目

```bash
npm run build
```

#### 5. 运行 Agent

```bash
npm start
```

## 📊 使用示例

### 示例 1: 分析代码并生成文档

```typescript
import { SmartDocAgent } from './src/agent/SmartDocAgent';

const agent = new SmartDocAgent();

// 分析代码
const code = `
  class UserService {
    async createUser(userData) {
      // 实现逻辑
    }
  }
`;

const analysis = await agent.analyzeCode(code, 'UserService.ts');

// 生成 API 文档
const apiDoc = await agent.generateAPIDoc(analysis);
```

### 示例 2: 生成项目 README

```typescript
const readme = await agent.generateREADME({
  name: 'MyProject',
  description: 'A great project',
  features: ['Feature 1', 'Feature 2'],
  techStack: ['TypeScript', 'Node.js'],
});
```

### 示例 3: 审核文档质量

```typescript
const review = await agent.reviewDocumentation(documentation);
console.log('评分:', review.score);
console.log('问题:', review.issues);
console.log('建议:', review.suggestions);
```

## 📂 项目结构

```
smart-doc-agent/
├── src/
│   ├── agent/              # Agent 核心实现
│   │   └── SmartDocAgent.ts
│   ├── analyzer/           # 代码分析模块  
│   │   └── CodeAnalyzer.ts
│   ├── generator/          # 文档生成模块
│   │   └── DocumentGenerator.ts
│   ├── cli/                # 命令行接口
│   │   └── pipeline.ts
│   ├── utils/              # 工具模块
│   │   ├── logger.ts       # 统一日志系统
│   │   ├── retry.ts        # 重试机制
│   │   ├── tokenTracker.ts # Token 追踪
│   │   ├── validation.ts   # 输入验证
│   │   └── index.ts
│   └── index.ts
├── generated_docs/         # 生成的文档
├── package.json
├── tsconfig.json
└── README.md
```

## 🎯 应用场景

### 场景 1: 自动 API 文档维护

- 代码变更时自动更新文档
- 保持 API 文档始终最新
- 减少手工维护工作

### 场景 2: 快速项目文档包生成

- 为新项目快速生成标准文档
- 包括 API 文档、部署指南、README
- 提高团队文档规范性

### 场景 3: 技术知识转移

- 将代码自动转化为学习资料
- 帮助新成员快速上手
- 构建团队知识库

### 场景 4: 文档质量审核

- 自动检查文档完整性
- 提供改进建议
- 确保文档质量标准

## 📈 预期效果

| 指标          | 提升     | 说明             |
| ----------- | ------ | -------------- |
| 文档生成效率      | 📈 95% | 从手工编写到自动生成     |
| 文档覆盖率       | 📈 85% | 自动覆盖 API 和核心功能 |
| 更新同步速度      | ⚡ 5分钟  | 代码变更到文档更新      |
| 团队生产力       | 📈 30% | 减少文档维护工作量      |
| 月均 Token 消耗 | \~50K  | 针对 20 人团队      |

## 🔧 可用命令

```bash
# 开发模式（监视文件变化）
npm run dev

# 构建项目
npm run build

# 启动应用
npm start

# 分析代码并生成文档
npm run analyze

# 生成文档
npm run generate
```

## ⚙️ 配置选项

在 `.env` 文件中配置：

```bash
# API Key
API_KEY=your_api_key_here

# API 基础 URL（任意 OpenAI 兼容接口）
BASE_URL=https://api.deepseek.com

# 模型名称
MODEL=deepseek-v4-flash

# 输出目录
OUTPUT_DIR=./generated_docs

# 日志级别（debug | info | warn | error）
LOG_LEVEL=info

# 文档扫描深度
SCAN_DEPTH=3
```

## ✨ 新增功能

本次更新添加了以下功能：

- **🌐 任意厂商兼容** - 支持所有 OpenAI 兼容接口，自由配置 BASE_URL/MODEL 即可接入
- **🔧 极简配置** - 只需 API_KEY + BASE_URL + MODEL 三个配置项
- **🔄 自动重试** - 网络错误时自动指数退避重试
- **💰 Token 追踪** - 完整统计 API 调用消耗
- **🛡️ 输入验证** - 防止不安全内容和格式错误
- **📝 统一日志** - 结构化、多级别日志系统
- **⚡ 并发优化** - 修复并发控制，支持全量文档聚合

## 🐛 常见问题

### Q: 如何处理 API 超时？

A: 系统已内置自动重试机制，会自动重试失败的请求

### Q: 如何减少 Token 消耗？

A: 减小 `SCAN_DEPTH` 配置值

### Q: 支持哪些编程语言？

A: 目前支持 TypeScript, JavaScript, Python, Java, Go, Rust, C++

### Q: 生成的文档质量如何保证？

A: 通过内置的审核模块和人工审核相结合

## 📄 许可证

MIT License - 详见 [LICENSE](./LICENSE)
