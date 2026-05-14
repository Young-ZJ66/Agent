import { OpenAI } from 'openai';
import { Logger, withRetry, isRetryableNetworkError, tokenTracker, InputValidator } from '../utils';

const logger = new Logger('SmartDocAgent');

interface AgentMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export interface CodeAnalysis {
  fileName: string;
  fileType: string;
  functions: FunctionInfo[];
  classes: ClassInfo[];
  summary: string;
}

interface FunctionInfo {
  name: string;
  parameters: string[];
  returnType: string;
  description: string;
}

interface ClassInfo {
  name: string;
  methods: FunctionInfo[];
  properties: PropertyInfo[];
  description: string;
}

interface PropertyInfo {
  name: string;
  type: string;
  description: string;
}

/**
 * 智能文档生成 Agent
 * 负责协调代码分析、文档生成、审核等多个子任务
 */
export class SmartDocAgent {
  private client: OpenAI;
  private model: string;
  private conversationHistory: AgentMessage[] = [];
  private maxHistoryLength: number;
  private temperature: number;
  private maxTokens: number;

  constructor(options?: {
    apiKey?: string;
    model?: string;
    baseURL?: string;
    maxHistoryLength?: number;
    temperature?: number;
    maxTokens?: number;
  }) {
    const { apiKey, model, baseURL, maxHistoryLength, temperature, maxTokens } = options || {};

    const finalApiKey = apiKey || process.env.API_KEY;
    if (!finalApiKey) {
      throw new Error('API_KEY 未设置，请在 .env 文件中配置');
    }

    const finalBaseURL = baseURL || process.env.BASE_URL;
    if (!finalBaseURL) {
      throw new Error('BASE_URL 未设置，请在 .env 文件中配置');
    }

    const finalModel = model || process.env.MODEL;
    if (!finalModel) {
      throw new Error('MODEL 未设置，请在 .env 文件中配置');
    }

    this.model = finalModel;
    this.maxHistoryLength = maxHistoryLength ?? 20;
    this.temperature = temperature ?? parseFloat(process.env.TEMPERATURE || '0.7');
    this.maxTokens = maxTokens ?? parseInt(process.env.MAX_TOKENS || '2000', 10);
    this.client = new OpenAI({
      apiKey: finalApiKey,
      baseURL: finalBaseURL,
      dangerouslyAllowBrowser: true,
    });

    logger.info(`API 地址: ${finalBaseURL}`);
    logger.info(`使用模型: ${finalModel}`);
  }

  /**
   * 初始化系统提示
   */
  private initializeSystemPrompt(): string {
    return `你是一个专业的技术文档生成Agent。你的职责是：
1. 分析代码结构和功能
2. 根据分析结果生成清晰的技术文档
3. 确保文档的准确性和完整性
4. 遵循Markdown格式标准

在处理每个任务时，你需要：
- 理解代码的意图和设计
- 提取关键信息和业务逻辑
- 生成易于理解的文档
- 标记任何需要人工审核的地方`;
  }

  /**
   * 发送消息到Agent
   */
  async chat(userMessage: string): Promise<string> {
    this.conversationHistory.push({
      role: 'user',
      content: userMessage,
    });

    this.trimHistory();

    const messages = [
      {
        role: 'system' as const,
        content: this.initializeSystemPrompt(),
      },
      ...this.conversationHistory,
    ];

    try {
      const response = await withRetry(
        async () => {
          logger.debug('发送 API 请求...');
          return await this.client.chat.completions.create({
            model: this.model,
            messages: messages,
            temperature: this.temperature,
            max_tokens: this.maxTokens,
          });
        },
        {
          shouldRetry: isRetryableNetworkError,
        }
      );

      if (response.usage) {
        tokenTracker.recordUsage(
          response.usage.prompt_tokens || 0,
          response.usage.completion_tokens || 0
        );
        logger.debug('Token 使用:', response.usage);
      }

      const assistantMessage =
        response.choices[0].message.content || '无法生成响应';

      this.conversationHistory.push({
        role: 'assistant',
        content: assistantMessage,
      });

      return assistantMessage;
    } catch (error: any) {
      logger.error('OpenAI 请求失败:', error);
      throw new Error(`Agent 交互失败: ${error.message}`);
    }
  }

  /**
   * 分析代码文件
   */
  async analyzeCode(codeContent: string, fileName: string): Promise<CodeAnalysis> {
    const validation = InputValidator.validateCodeContent(codeContent, fileName);
    if (!validation.isValid) {
      throw new Error(`输入验证失败: ${validation.errors.join(', ')}`);
    }

    logger.info(`开始分析文件: ${fileName}`);

    const prompt = `请分析以下代码文件，提取关键信息：
文件名: ${fileName}

\`\`\`
${codeContent}
\`\`\`

请返回JSON格式的分析结果，包含：
- 主要函数（名称、参数、返回类型、功能描述）
- 类定义（名称、方法、属性、功能描述）
- 文件的总体功能总结`;

    const response = await this.chat(prompt);
    const result = this.parseAnalysisResponse(response);
    logger.info(`文件分析完成: ${fileName}`);
    return result;
  }

  /**
   * 生成API文档
   */
  async generateAPIDoc(analysis: CodeAnalysis): Promise<string> {
    const prompt = `基于以下代码分析结果，生成专业的API文档：

${JSON.stringify(analysis, null, 2)}

请生成Markdown格式的API文档，包括：
1. 文件概述
2. 导出函数/类列表
3. 每个函数/类的详细说明
4. 使用示例
5. 注意事项`;

    return await this.chat(prompt);
  }

  /**
   * 生成部署文档
   */
  async generateDeploymentDoc(projectStructure: string): Promise<string> {
    const prompt = `基于以下项目结构，生成部署文档：

${projectStructure}

请生成包含以下内容的部署指南：
1. 环境要求
2. 依赖安装
3. 配置步骤
4. 启动命令
5. 常见问题解决
6. 监控和日志`;

    return await this.chat(prompt);
  }

  /**
   * 生成README
   */
  async generateREADME(projectInfo: {
    name: string;
    description: string;
    features: string[];
    techStack: string[];
  }): Promise<string> {
    const validation = InputValidator.validateProjectInfo(projectInfo);
    if (!validation.isValid) {
      throw new Error(`输入验证失败: ${validation.errors.join(', ')}`);
    }

    logger.info('开始生成 README...');

    const prompt = `为以下项目生成专业的README：

项目名: ${projectInfo.name}
项目描述: ${projectInfo.description}
主要特性: ${projectInfo.features.join(', ')}
技术栈: ${projectInfo.techStack.join(', ')}

请生成一个完整的README.md，包括：
1. 项目简介
2. 主要特性
3. 快速开始
4. 安装指南
5. 使用示例
6. 贡献指南
7. 许可证
8. 联系方式`;

    const result = await this.chat(prompt);
    logger.info('README 生成完成');
    return result;
  }

  /**
   * 审核文档质量
   */
  async reviewDocumentation(documentation: string): Promise<{
    score: number;
    issues: string[];
    suggestions: string[];
  }> {
    const prompt = `请审核以下文档的质量：

${documentation}

请给出：
1. 总体评分（1-10分）
2. 发现的问题列表
3. 改进建议

请以JSON格式返回结果`;

    const response = await this.chat(prompt);
    return this.parseReviewResponse(response);
  }

  /**
   * 从文本中提取第一个完整的 JSON 对象
   * 使用括号深度追踪，避免贪婪正则的嵌套匹配问题
   */
  private extractJSON(text: string): string | null {
    const start = text.indexOf('{');
    if (start === -1) return null;

    let depth = 0;
    let inString = false;
    let escape = false;

    for (let i = start; i < text.length; i++) {
      const char = text[i];

      if (escape) {
        escape = false;
        continue;
      }

      if (char === '\\' && inString) {
        escape = true;
        continue;
      }

      if (char === '"') {
        inString = !inString;
        continue;
      }

      if (inString) continue;

      if (char === '{') {
        depth++;
      } else if (char === '}') {
        depth--;
        if (depth === 0) {
          return text.substring(start, i + 1);
        }
      }
    }

    return null;
  }

  /**
   * 解析代码分析响应
   */
  private parseAnalysisResponse(response: string): CodeAnalysis {
    try {
      const jsonStr = this.extractJSON(response);
      if (jsonStr) {
        return JSON.parse(jsonStr);
      }
    } catch (e) {
      logger.error('解析分析结果失败:', e);
    }

    return {
      fileName: 'unknown',
      fileType: 'unknown',
      functions: [],
      classes: [],
      summary: response,
    };
  }

  /**
   * 解析审核响应
   */
  private parseReviewResponse(
    response: string
  ): {
    score: number;
    issues: string[];
    suggestions: string[];
  } {
    try {
      const jsonStr = this.extractJSON(response);
      if (jsonStr) {
        return JSON.parse(jsonStr);
      }
    } catch (e) {
      logger.error('解析审核结果失败:', e);
    }

    return {
      score: 5,
      issues: ['无法解析审核结果'],
      suggestions: ['请检查文档格式'],
    };
  }

  /**
   * 裁剪对话历史，防止无限增长
   * 保留最近的 N 条消息
   */
  private trimHistory(): void {
    if (this.conversationHistory.length > this.maxHistoryLength) {
      const excess = this.conversationHistory.length - this.maxHistoryLength;
      this.conversationHistory = this.conversationHistory.slice(excess);
      logger.debug(`对话历史已裁剪，移除了 ${excess} 条旧消息`);
    }
  }

  /**
   * 清空对话历史
   */
  clearHistory(): void {
    this.conversationHistory = [];
  }
}
