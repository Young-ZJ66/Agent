/**
 * Token 消耗统计
 */
export interface TokenStats {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  requestCount: number;
}

/**
 * Token 追踪器
 * 用于统计 API 调用的 Token 消耗
 */
export class TokenTracker {
  private stats: TokenStats = {
    promptTokens: 0,
    completionTokens: 0,
    totalTokens: 0,
    requestCount: 0,
  };

  /**
   * 记录一次 API 调用的 Token 消耗
   */
  recordUsage(promptTokens: number, completionTokens: number): void {
    this.stats.promptTokens += promptTokens;
    this.stats.completionTokens += completionTokens;
    this.stats.totalTokens += promptTokens + completionTokens;
    this.stats.requestCount++;
  }

  /**
   * 获取当前统计
   */
  getStats(): Readonly<TokenStats> {
    return { ...this.stats };
  }

  /**
   * 重置统计
   */
  reset(): void {
    this.stats = {
      promptTokens: 0,
      completionTokens: 0,
      totalTokens: 0,
      requestCount: 0,
    };
  }

  /**
   * 获取格式化的统计报告
   */
  getReport(): string {
    return `Token 使用统计:
- 请求次数: ${this.stats.requestCount}
- Prompt Tokens: ${this.stats.promptTokens}
- Completion Tokens: ${this.stats.completionTokens}
- 总计: ${this.stats.totalTokens}`;
  }
}

/**
 * 全局 Token 追踪器实例
 */
export const tokenTracker = new TokenTracker();
