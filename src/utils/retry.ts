import { logger } from './logger';

/**
 * 重试配置选项
 */
export interface RetryOptions {
  maxRetries?: number;
  initialDelayMs?: number;
  maxDelayMs?: number;
  backoffMultiplier?: number;
  shouldRetry?: (error: any) => boolean;
}

/**
 * 默认重试配置
 */
const DEFAULT_OPTIONS: RetryOptions = {
  maxRetries: 3,
  initialDelayMs: 1000,
  maxDelayMs: 30000,
  backoffMultiplier: 2,
  shouldRetry: () => true,
};

/**
 * 等待指定毫秒数
 */
function wait(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * 计算指数退避延迟
 */
function calculateDelay(attempt: number, options: Required<RetryOptions>): number {
  const delay = options.initialDelayMs * Math.pow(options.backoffMultiplier, attempt);
  return Math.min(delay, options.maxDelayMs);
}

/**
 * 带重试的异步函数执行器
 * 使用指数退避策略
 */
export async function withRetry<T>(
  fn: () => Promise<T>,
  options: RetryOptions = {}
): Promise<T> {
  const opts = { ...DEFAULT_OPTIONS, ...options } as Required<RetryOptions>;
  let lastError: any;

  for (let attempt = 0; attempt <= opts.maxRetries; attempt++) {
    try {
      if (attempt > 0) {
        logger.debug(`重试第 ${attempt} 次...`);
      }
      return await fn();
    } catch (error) {
      lastError = error;
      
      if (attempt === opts.maxRetries || !opts.shouldRetry(error)) {
        break;
      }

      const delay = calculateDelay(attempt, opts);
      logger.warn(`操作失败，${delay}ms 后重试:`, error instanceof Error ? error.message : String(error));
      await wait(delay);
    }
  }

  throw lastError;
}

/**
 * 判断是否是可重试的网络错误
 */
export function isRetryableNetworkError(error: any): boolean {
  if (error instanceof Error) {
    const message = error.message.toLowerCase();
    return [
      'timeout',
      'network error',
      'econnreset',
      'econnrefused',
      'etimedout',
      '500',
      '502',
      '503',
      '504',
      'rate limit',
      'too many requests',
    ].some(keyword => message.includes(keyword));
  }
  return false;
}
