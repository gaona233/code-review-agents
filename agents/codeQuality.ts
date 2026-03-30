import OpenAI from 'openai';
import { BaseAgent, ReviewResult, CodeChange, Issue } from './base';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export class CodeQualityAgent extends BaseAgent {
  name = 'Code Quality Agent';

  async review(changes: CodeChange[]): Promise<ReviewResult> {
    const issues: Issue[] = [];
    let totalScore = 100;

    for (const change of changes) {
      const fileIssues = await this.analyzeFile(change);
      issues.push(...fileIssues);
      totalScore -= fileIssues.length * 5;
    }

    return {
      agent: this.name,
      severity: totalScore < 60 ? 'critical' : totalScore < 80 ? 'warning' : 'info',
      issues,
      summary: `发现 ${issues.length} 个代码质量问题`,
      score: Math.max(0, totalScore),
    };
  }

  private async analyzeFile(change: CodeChange): Promise<Issue[]> {
    const prompt = `分析以下代码变更的质量问题：

文件：${change.filename}
变更：
\`\`\`
${change.patch}
\`\`\`

检查以下方面：
1. 代码复杂度
2. 命名规范
3. 代码重复
4. 最佳实践

以JSON格式返回问题列表：
[{"type": "问题类型", "message": "问题描述", "suggestion": "改进建议"}]`;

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
