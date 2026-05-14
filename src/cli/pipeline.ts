import { SmartDocAgent } from '../agent/SmartDocAgent';
import type { CodeAnalysis } from '../agent/SmartDocAgent';
import { CodeAnalyzer } from '../analyzer/CodeAnalyzer';
import { DocumentGenerator } from '../generator/DocumentGenerator';
import { Logger, tokenTracker, InputValidator } from '../utils';

const logger = new Logger('Pipeline');

/**
 * 带并发限制的批量执行器
 * 使用 Promise.all 分块处理，简单可靠
 */
async function runWithConcurrencyLimit<T, R>(
  items: T[],
  limit: number,
  asyncFn: (item: T) => Promise<R>
): Promise<R[]> {
  const results: R[] = [];
  
  for (let i = 0; i < items.length; i += limit) {
    const chunk = items.slice(i, i + limit);
    const chunkResults = await Promise.all(
      chunk.map(async (item) => {
        try {
          return await asyncFn(item);
        } catch (error) {
          logger.warn('单个任务失败，跳过:', error instanceof Error ? error.message : String(error));
          return null;
        }
      })
    );
    results.push(...chunkResults.filter((r): r is R => r !== null));
  }
  
  return results;
}

/**
 * 主函数 - 智能文档生成工作流
 */
export async function runDocumentationPipeline() {
  logger.info('启动智能文档生成 Agent...');

  try {
    const envValidation = InputValidator.validateEnvConfig();
    if (!envValidation.isValid) {
      throw new Error(envValidation.errors.join(', '));
    }

    tokenTracker.reset();

    const scanDir = process.env.SCAN_DIR || './src';
    const outputDir = process.env.OUTPUT_DIR || './generated_docs';
    const scanDepth = parseInt(process.env.SCAN_DEPTH || '3', 10);

    const agent = new SmartDocAgent();
    const analyzer = new CodeAnalyzer();
    const generator = new DocumentGenerator(outputDir);

    logger.info(`扫描目录: ${scanDir}, 输出目录: ${outputDir}, 扫描深度: ${scanDepth}`);
    logger.info('第1步: 批量分析代码结构...');
    const allFiles = analyzer.readDirectory(scanDir, scanDepth);
    
    if (allFiles.length === 0) {
      throw new Error('未找到任何可分析的代码文件！');
    }

    logger.info(`发现 ${allFiles.length} 个文件，开始分析（并发限制：3）...`);
    const concurrencyLimit = 3;
    const analysisResults = await runWithConcurrencyLimit(
      allFiles,
      concurrencyLimit,
      async (file) => await agent.analyzeCode(file.content, file.name)
    );
    
    logger.info(`所有代码分析完成，共分析 ${analysisResults.length} 个文件`);

    const failedSteps: string[] = [];

    logger.info('第2步: 聚合生成 API 文档...');
    try {
      const combinedAnalysis = combineAnalyses(analysisResults);
      const apiDoc = await agent.generateAPIDoc(combinedAnalysis);
      generator.saveDocument('api.md', apiDoc);
      logger.info('API 文档已生成');
    } catch (error) {
      logger.error('API 文档生成失败:', error);
      failedSteps.push('API 文档生成');
    }

    logger.info('第3步: 生成 README...');
    try {
      const readme = await agent.generateREADME({
        name: 'Smart Document Agent',
        description: '基于 OpenClaw 的智能文档生成系统',
        features: [
          '自动代码分析',
          '智能文档生成',
          'Markdown 格式输出',
          '支持多语言代码',
        ],
        techStack: ['TypeScript', 'OpenAI API', 'Node.js'],
      });
      generator.saveDocument('README.md', readme);
      logger.info('README 已生成');
    } catch (error) {
      logger.error('README 生成失败:', error);
      failedSteps.push('README 生成');
    }

    logger.info('第4步: 生成部署指南...');
    try {
      const projectTree = analyzer.generateProjectTree(scanDir, '', scanDepth);
      const deploymentGuide = await agent.generateDeploymentDoc(projectTree);
      generator.saveDocument('deployment.md', deploymentGuide);
      logger.info('部署指南已生成');
    } catch (error) {
      logger.error('部署指南生成失败:', error);
      failedSteps.push('部署指南生成');
    }

    logger.info('第5步: 审核文档质量...');
    try {
      const apiDocContent = generator.listDocuments().includes('api.md')
        ? '（已生成的 API 文档）'
        : '';
      if (apiDocContent) {
        const review = await agent.reviewDocumentation(apiDocContent);
        logger.info(`文档评分: ${review.score}/10`);
        if (review.issues.length > 0) {
          logger.warn('发现的问题:', review.issues);
        }
        logger.info('改进建议:', review.suggestions);
      }
    } catch (error) {
      logger.error('文档审核失败:', error);
      failedSteps.push('文档审核');
    }

    logger.info('第6步: 生成总结...');
    try {
      const summaryContent = generateFinalSummary(analysisResults.length);
      generator.saveDocument('SUMMARY.md', summaryContent);
    } catch (error) {
      logger.error('总结生成失败:', error);
      failedSteps.push('总结生成');
    }

    if (failedSteps.length > 0) {
      logger.warn(`以下步骤执行失败: ${failedSteps.join(', ')}`);
    }

    logger.info('✅ 文档生成完成！');
    logger.info('生成的文档:');
    const docs = generator.listDocuments();
    docs.forEach((doc) => {
      logger.info(`  - ${doc}`);
    });
    logger.info(`所有文档已保存到: ${generator.getOutputDir()}`);
    logger.info(tokenTracker.getReport());
  } catch (error) {
    logger.error('执行失败:', error);
    process.exit(1);
  }
}

/**
 * 合并多个代码分析结果为一个
 */
function combineAnalyses(analyses: CodeAnalysis[]): CodeAnalysis {
  if (analyses.length === 0) {
    return { fileName: 'unknown', fileType: 'unknown', functions: [], classes: [], summary: '无分析结果' };
  }

  if (analyses.length === 1) {
    return analyses[0];
  }

  const allFunctions = analyses.flatMap(a => a.functions || []);
  const allClasses = analyses.flatMap(a => a.classes || []);
  const summaries = analyses.map(a => a.summary || '').filter(Boolean);

  return {
    fileName: 'combined',
    fileType: 'combined',
    functions: allFunctions.slice(0, 50),
    classes: allClasses.slice(0, 30),
    summary: `聚合了 ${analyses.length} 个文件的分析结果。\n\n` + summaries.slice(0, 5).join('\n\n'),
  };
}

/**
 * 生成最终总结文档
 */
function generateFinalSummary(fileCount: number): string {
  const stats = tokenTracker.getStats();
  return `# 文档生成总结

## 项目信息
- **生成时间**: ${new Date().toISOString()}
- **分析文件数**: ${fileCount}

## API 消耗统计
- **请求次数**: ${stats.requestCount}
- **Prompt Tokens**: ${stats.promptTokens}
- **Completion Tokens**: ${stats.completionTokens}
- **总计 Tokens**: ${stats.totalTokens}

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
}

// 如果直接运行此文件
if (require.main === module) {
  runDocumentationPipeline();
}
