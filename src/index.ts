import 'dotenv/config';
import { runDocumentationPipeline } from './cli/pipeline';
import { Logger, InputValidator } from './utils';

const logger = new Logger('Main');

/**
 * 应用入口
 */
async function main() {
  const validation = InputValidator.validateEnvConfig();
  if (!validation.isValid) {
    logger.error('致命错误:', validation.errors.join(', '));
    logger.error('请在 .env 配置文件中设置 API_KEY、BASE_URL、MODEL');
    process.exit(1);
  }

  try {
    await runDocumentationPipeline();
  } catch (error) {
    logger.error('应用出错:', error);
    process.exit(1);
  }
}

main();
