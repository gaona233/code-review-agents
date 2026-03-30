import OpenAI from 'openai';
import { BaseAgent, ReviewResult, CodeChange, Issue } from './base';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export class TestingAgent extends BaseAgent {
  name = 'Testing Agent';

  async review(changes: CodeChange[]): Promise<ReviewResult> {
    const issues: Issue[] = [];

    for (const change of changes) {
      if (this.isTestFile(change.filename)) continue;
      const fileIssues = await this.analyzeFile(change);
      issues.push(...fileIssues);
    }

    return {
      agent: this.name,
      severity: issues.length > 5 ? 'warning' : 'info',
      issues,
      summary: `发现 ${issues.length} 个测试相关问题`,
      score: Math.max(0, 100 - issues.length * 8),
    };
  }

  private isTestFile(filename: string): boolean {
    return /\.(test|spec)\.(ts|js|tsx|jsx)$/.test(filename);
  }

  private async analyzeFile(change: CodeChange): Promise<Issue[]> {
    const prompt = `检查代码是否需要测试：

${change.filename}
\`\`\`
${change.patch}
\`\`\`

判断是否需要单元测试、集成测试。返回JSON：[{"type": "测试类型", "message": "建议", "suggestion": "测试用例建议"}]`;

    const response = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0,
    });

    try {
      const result = JSON.parse(response.choices[0].message.content || '[]');
      return result.map((issue: any) => ({
        file: change.filename,
        type: issue.type,
        message: issue.message,
        suggestion: issue.suggestion,
      }));
    } catch {
      return [];
    }
  }
}
