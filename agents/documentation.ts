import OpenAI from 'openai';
import { BaseAgent, ReviewResult, CodeChange, Issue } from './base';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export class DocumentationAgent extends BaseAgent {
  name = 'Documentation Agent';

  async review(changes: CodeChange[]): Promise<ReviewResult> {
    const issues: Issue[] = [];

    for (const change of changes) {
      const fileIssues = await this.analyzeFile(change);
      issues.push(...fileIssues);
    }

    return {
      agent: this.name,
      severity: 'info',
      issues,
      summary: `发现 ${issues.length} 个文档问题`,
      score: Math.max(0, 100 - issues.length * 5),
    };
  }

  private async analyzeFile(change: CodeChange): Promise<Issue[]> {
    const prompt = `检查代码注释和文档：

${change.filename}
\`\`\`
${change.patch}
\`\`\`

检查：函数注释、复杂逻辑说明、API文档

返回JSON：[{"type": "文档类型", "message": "缺失或不足", "suggestion": "建议"}]`;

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
