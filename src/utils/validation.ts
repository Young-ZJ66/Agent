/**
 * 输入验证结果
 */
export interface ValidationResult {
  isValid: boolean;
  errors: string[];
}

/**
 * 输入验证工具类
 */
export class InputValidator {
  /**
   * 验证代码内容
   */
  static validateCodeContent(content: string, fileName: string): ValidationResult {
    const errors: string[] = [];

    if (!content || content.trim().length === 0) {
      errors.push('代码内容不能为空');
    }

    if (content.length > 100000) {
      errors.push('代码内容过大（超过100KB）');
    }

    if (!fileName || fileName.trim().length === 0) {
      errors.push('文件名不能为空');
    }

    const dangerousPatterns = [
      /<script>/i,
      /javascript:/i,
      /on\w+=/i,
    ];

    for (const pattern of dangerousPatterns) {
      if (pattern.test(content)) {
        errors.push('检测到潜在的不安全内容');
        break;
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * 验证项目信息
   */
  static validateProjectInfo(info: {
    name: string;
    description: string;
    features: string[];
    techStack: string[];
  }): ValidationResult {
    const errors: string[] = [];

    if (!info.name || info.name.trim().length === 0) {
      errors.push('项目名称不能为空');
    }

    if (info.name.length > 100) {
      errors.push('项目名称过长');
    }

    if (!info.description || info.description.trim().length === 0) {
      errors.push('项目描述不能为空');
    }

    if (!Array.isArray(info.features)) {
      errors.push('features 必须是数组');
    }

    if (!Array.isArray(info.techStack)) {
      errors.push('techStack 必须是数组');
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * 验证环境变量配置
   */
  static validateEnvConfig(): ValidationResult {
    const errors: string[] = [];
    const apiKey = process.env.API_KEY;
    const baseURL = process.env.BASE_URL;
    const model = process.env.MODEL;

    if (!apiKey) {
      errors.push('未设置 API_KEY 环境变量');
    } else if (apiKey.length < 10) {
      errors.push('API Key 格式看起来不正确');
    }

    if (!baseURL) {
      errors.push('未设置 BASE_URL 环境变量');
    }

    if (!model) {
      errors.push('未设置 MODEL 环境变量');
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }
}
