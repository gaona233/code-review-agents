import OpenAI from 'openai';
import { BaseAgent, ReviewResult, CodeChange, Issue } from './base';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export class SecurityAgent extends BaseAgent {
  name = 'Security Agent';

  async review(changes: CodeChange[]): Promise<ReviewResult> {
    const issues: Issue[] = [];

    for (const change of changes) {
      const fileIssues = await this.analyzeFile(change);
      issues.push(...fileIssues);
    }

    const criticalCount = issues.filter(i => i.type.includes('critical')).length;

    return {
      agent: this.name,
      severity: criticalCount > 0 ? 'critical' : issues.length > 0 ? 'warning' : 'info',
      issues,
      summary: `发现 ${issues.length} 个安全问题（${criticalCount} 个严重）`,
      score: Math.max(0, 100 - criticalCount * 20 - (issues.length - criticalCount) * 5),
    };
  }

  private async analyzeFile(change: CodeChange): Promise<Issue[]> {
    const prompt = `检查以下代码的安全漏洞：

文件：${change.filename}
\`\`\`
${change.patch}
\`\`\`

检查：SQL注入、XSS、CSRF、敏感信息泄露、不安全的依赖

返回JSON：[{"type": "漏洞类型", "message": "描述", "suggestion": "修复建议"}]`;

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
