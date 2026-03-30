import OpenAI from 'openai';
import { BaseAgent, ReviewResult, CodeChange, Issue } from './base';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export class PerformanceAgent extends BaseAgent {
  name = 'Performance Agent';

  async review(changes: CodeChange[]): Promise<ReviewResult> {
    const issues: Issue[] = [];

    for (const change of changes) {
      const fileIssues = await this.analyzeFile(change);
      issues.push(...fileIssues);
    }

    return {
      agent: this.name,
      severity: issues.length > 3 ? 'warning' : 'info',
      issues,
      summary: `发现 ${issues.length} 个性能问题`,
      score: Math.max(0, 100 - issues.length * 10),
    };
  }

  private async analyzeFile(change: CodeChange): Promise<Issue[]> {
    const prompt = `分析代码性能问题：

${change.filename}
\`\`\`
${change.patch}
\`\`\`

检查：循环优化、内存泄漏、不必要的计算、数据库查询优化

返回JSON：[{"type": "性能问题", "message": "描述", "suggestion": "优化建议"}]`;

    const response = await openai.chat.completions.create({
      model: 'gpt-4',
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
