import fs from 'fs';
import path from 'path';
import { Logger } from '../utils';

const logger = new Logger('DocumentGenerator');

/**
 * 文档生成器
 * 负责将生成的文档内容保存到文件
 */
export class DocumentGenerator {
  private outputDir: string;

  constructor(outputDir: string = './docs') {
    this.outputDir = outputDir;
    this.ensureOutputDir();
  }

  /**
   * 确保输出目录存在
   */
  private ensureOutputDir(): void {
    if (!fs.existsSync(this.outputDir)) {
      fs.mkdirSync(this.outputDir, { recursive: true });
    }
  }

  /**
   * 保存文档到文件
   * 如果文件已存在，先创建 .bak 备份
   */
  saveDocument(fileName: string, content: string): string {
    const filePath = path.join(this.outputDir, fileName);
    const dir = path.dirname(filePath);

    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    if (fs.existsSync(filePath)) {
      const backupPath = filePath + '.bak';
      fs.copyFileSync(filePath, backupPath);
      logger.warn(`文件已存在，已备份至: ${backupPath}`);
    }

    fs.writeFileSync(filePath, content, 'utf-8');
    logger.info(`文档已保存: ${filePath}`);
    return filePath;
  }

  /**
   * 生成API文档索引
   */
  generateIndex(documentFiles: string[]): string {
    const index = `# 文档索引

生成时间: ${new Date().toISOString()}

## 包含的文档

${documentFiles.map((file) => `- [${file}](./${file})`).join('\n')}

---

这是由智能文档生成 Agent 自动生成的文档索引。
`;
    return index;
  }

  /**
   * 生成批量文档摘要
   */
  generateSummary(
    projectName: string,
    documentCount: number,
    totalTokensUsed: number
  ): string {
    const summary = `# 文档生成总结

## 项目信息
- **项目名**: ${projectName}
- **生成时间**: ${new Date().toISOString()}
- **生成的文档数**: ${documentCount}
- **消耗 Token 数**: ${totalTokensUsed}

## 生成的文档类型
- API 文档
- 部署指南
- README
- 使用指南
- 架构文档

## 下一步建议
1. 审核生成的文档内容
2. 补充项目特定的详细信息
3. 更新维护和支持信息
4. 发布到技术文档系统

---

**注**: 本文档由智能 Agent 自动生成，建议人工审核后发布。
`;
    return summary;
  }

  /**
   * 获取输出目录路径
   */
  getOutputDir(): string {
    return this.outputDir;
  }

  /**
   * 列出已生成的文档
   */
  listDocuments(): string[] {
    if (!fs.existsSync(this.outputDir)) {
      return [];
    }

    const files: string[] = [];

    const traverse = (dir: string) => {
      const entries = fs.readdirSync(dir);

      for (const entry of entries) {
        const fullPath = path.join(dir, entry);
        const stats = fs.statSync(fullPath);

        if (stats.isDirectory()) {
          traverse(fullPath);
        } else if (entry.endsWith('.md')) {
          files.push(path.relative(this.outputDir, fullPath));
        }
      }
    };

    traverse(this.outputDir);
    return files;
  }
}

/**
 * 模板生成器
 * 提供常用的文档模板
 */
export class TemplateGenerator {
  /**
   * API 文档模板
   */
  static getAPITemplate(moduleName: string): string {
    return `# ${moduleName} API 文档

## 概述
此文档描述了 ${moduleName} 模块的 API 接口。

## 目录
- [快速开始](#快速开始)
- [API 参考](#api-参考)
- [示例](#示例)

## 快速开始

### 安装
\`\`\`bash
npm install ${moduleName.toLowerCase()}
\`\`\`

### 基础使用
\`\`\`typescript
import { ${moduleName} } from '${moduleName.toLowerCase()}';

const instance = new ${moduleName}();
// 使用实例
\`\`\`

## API 参考

### 主要类和函数

#### class ${moduleName}
主要的 ${moduleName} 类。

**构造函数**
\`\`\`typescript
constructor(options?: Options)
\`\`\`

**属性和方法**
- 待补充...

## 示例

### 示例 1: 基础使用
\`\`\`typescript
// 示例代码待补充
\`\`\`

## 常见问题

Q: 如何...?  
A: 

---
**最后更新**: ${new Date().toISOString()}
`;
  }

  /**
   * 部署指南模板
   */
  static getDeploymentTemplate(projectName: string): string {
    return `# ${projectName} 部署指南

## 系统要求

- Node.js >= 16.0
- npm >= 8.0
- 操作系统: Linux/macOS/Windows

## 前置依赖

\`\`\`bash
# 安装 Node.js
# 根据操作系统选择合适的版本

# 验证安装
node --version
npm --version
\`\`\`

## 部署步骤

### 1. 克隆或下载代码
\`\`\`bash
git clone <repository-url>
cd ${projectName.toLowerCase()}
\`\`\`

### 2. 安装依赖
\`\`\`bash
npm install
\`\`\`

### 3. 配置环境变量
\`\`\`bash
cp .env.example .env
# 编辑 .env 文件，填入必要的配置
\`\`\`

### 4. 构建
\`\`\`bash
npm run build
\`\`\`

### 5. 启动应用
\`\`\`bash
npm start
\`\`\`

## 常见问题排查

### 问题 1: 端口被占用
解决方案: 修改 .env 中的 PORT 配置

### 问题 2: 数据库连接失败
解决方案: 检查数据库服务是否运行，验证连接字符串

## 监控和日志

- 日志位置: \`./logs\`
- 实时监控: 可通过管理面板访问

---
**最后更新**: ${new Date().toISOString()}
`;
  }

  /**
   * README 模板
   */
  static getREADMETemplate(projectName: string, description: string): string {
    return `# ${projectName}

${description}

## ✨ 主要特性

- 功能 1
- 功能 2
- 功能 3

## 🚀 快速开始

### 安装
\`\`\`bash
npm install
\`\`\`

### 使用
\`\`\`bash
npm start
\`\`\`

## 📖 文档

- [API 文档](./docs/api.md)
- [部署指南](./docs/deployment.md)
- [开发指南](./docs/development.md)

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！

## 📄 许可证

MIT

## 📧 联系方式

有问题？请提交 Issue 或联系维护者。

---
**最后更新**: ${new Date().toISOString()}
`;
  }
}
