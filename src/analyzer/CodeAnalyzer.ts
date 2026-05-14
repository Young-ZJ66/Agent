import fs from 'fs';
import path from 'path';
import { Logger } from '../utils';

const logger = new Logger('CodeAnalyzer');

export interface FileInfo {
  path: string;
  name: string;
  extension: string;
  size: number;
  content: string;
}

/**
 * 代码分析工具
 * 用于读取和分析代码文件
 */
export class CodeAnalyzer {
  private supportedExtensions = ['.ts', '.js', '.py', '.java', '.go', '.rs', '.cpp'];

  /**
   * 读取文件内容
   */
  readFile(filePath: string): FileInfo {
    const absolutePath = path.resolve(filePath);
    const content = fs.readFileSync(absolutePath, 'utf-8');
    const name = path.basename(filePath);
    const extension = path.extname(filePath);
    const size = fs.statSync(absolutePath).size;

    return {
      path: absolutePath,
      name,
      extension,
      size,
      content,
    };
  }

  /**
   * 递归读取目录中的所有代码文件
   */
  readDirectory(dirPath: string, maxDepth: number = 3): FileInfo[] {
    const files: FileInfo[] = [];
    const absolutePath = path.resolve(dirPath);

    const traverse = (dir: string, depth: number) => {
      if (depth > maxDepth) return;

      try {
        const entries = fs.readdirSync(dir);

        for (const entry of entries) {
          // 跳过常见的忽略目录
          if (
            [
              'node_modules',
              '.git',
              'dist',
              'build',
              '.next',
              '.venv',
              '__pycache__',
            ].includes(entry)
          ) {
            continue;
          }

          const fullPath = path.join(dir, entry);
          const stats = fs.statSync(fullPath);

          if (stats.isDirectory()) {
            traverse(fullPath, depth + 1);
          } else if (this.isSupportedFile(entry)) {
            files.push(this.readFile(fullPath));
          }
        }
      } catch (e) {
        logger.error(`读取目录失败: ${dir}`, e);
      }
    };

    traverse(absolutePath, 0);
    return files;
  }

  /**
   * 检查是否是支持的文件类型
   */
  private isSupportedFile(fileName: string): boolean {
    const ext = path.extname(fileName);
    return this.supportedExtensions.includes(ext);
  }

  /**
   * 根据文件类型统计函数数量
   * 覆盖常见语言的关键函数定义模式
   */
  private countFunctions(content: string, extension: string): number {
    const patterns: Record<string, RegExp[]> = {
      '.ts': [
        /function\s+\w+/g,
        /async\s+function\s+\w+/g,
        /=>\s*\{/g,
        /\((?:async\s+)?\w+\s*:\s*\w+/g,
      ],
      '.js': [
        /function\s+\w+/g,
        /async\s+function\s+\w+/g,
        /=>\s*\{/g,
      ],
      '.py': [
        /def\s+\w+/g,
        /async\s+def\s+\w+/g,
      ],
      '.go': [
        /func\s+(?:\(\w+\s+\*?\w+\)\s+)?\w+/g,
      ],
      '.java': [
        /(?:public|private|protected|static|\s)+[\w<>\[\]]+\s+(\w+)\s*\(/g,
      ],
      '.rs': [
        /fn\s+\w+/g,
        /async\s+fn\s+\w+/g,
      ],
      '.cpp': [
        /[\w:]+\s+(\w+)\s*\([^)]*\)\s*(?:const\s*)?\{/g,
      ],
    };

    const extPatterns = patterns[extension];
    if (!extPatterns) return 0;

    const counted = new Set<string>();
    let total = 0;

    for (const pattern of extPatterns) {
      const matches = content.match(pattern);
      if (matches) {
        for (const m of matches) {
          if (!counted.has(m)) {
            counted.add(m);
            total++;
          }
        }
      }
    }

    return total;
  }

  /**
   * 提取文件摘要（前N行和关键信息）
   */
  extractSummary(fileInfo: FileInfo, maxLines: number = 50): string {
    const lines = fileInfo.content.split('\n');
    const summary = lines.slice(0, maxLines).join('\n');

    const stats = {
      totalLines: lines.length,
      functions: this.countFunctions(fileInfo.content, fileInfo.extension),
      classes: (fileInfo.content.match(/class\s+\w+/g) || []).length,
      imports: (fileInfo.content.match(/import\s|from\s|require\s/g) || []).length,
    };

    return `文件: ${fileInfo.name}
类型: ${fileInfo.extension}
大小: ${fileInfo.size} 字节
行数: ${stats.totalLines}
函数数: ${stats.functions}
类数: ${stats.classes}
导入数: ${stats.imports}

内容摘要:
\`\`\`
${summary}
\`\`\``;
  }

  /**
   * 生成项目结构树
   */
  generateProjectTree(
    dirPath: string,
    prefix: string = '',
    maxDepth: number = 3
  ): string {
    const absolutePath = path.resolve(dirPath);
    let tree = '';

    const traverse = (dir: string, currentPrefix: string, depth: number) => {
      if (depth > maxDepth) return;

      try {
        const entries = fs.readdirSync(dir).sort();
        const ignorePatterns = ['node_modules', '.git', 'dist', '.next', '.venv'];

        const filteredEntries = entries.filter((entry) => !ignorePatterns.includes(entry));

        filteredEntries.forEach((entry, index) => {
          const fullPath = path.join(dir, entry);
          const stats = fs.statSync(fullPath);
          const isLast = index === filteredEntries.length - 1;
          const connector = isLast ? '└── ' : '├── ';
          const nextPrefix = currentPrefix + (isLast ? '    ' : '│   ');

          tree += currentPrefix + connector + entry;

          if (stats.isDirectory()) {
            tree += '/\n';
            traverse(fullPath, nextPrefix, depth + 1);
          } else {
            tree += '\n';
          }
        });
      } catch (e) {
        logger.error(`生成树失败: ${dir}`, e);
      }
    };

    tree = absolutePath + '/\n';
    traverse(absolutePath, '', 0);
    return tree;
  }
}
