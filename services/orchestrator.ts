import { CodeQualityAgent } from '../agents/codeQuality';
import { SecurityAgent } from '../agents/security';
import { PerformanceAgent } from '../agents/performance';
import { TestingAgent } from '../agents/testing';
import { DocumentationAgent } from '../agents/documentation';
import { BaseAgent, ReviewResult, CodeChange } from '../agents/base';
import { agentConfigs } from '../config/agents';

export class AgentOrchestrator {
  private agents: BaseAgent[] = [];

  constructor() {
    if (agentConfigs.codeQuality.enabled) this.agents.push(new CodeQualityAgent());
    if (agentConfigs.security.enabled) this.agents.push(new SecurityAgent());
    if (agentConfigs.performance.enabled) this.agents.push(new PerformanceAgent());
    if (agentConfigs.testing.enabled) this.agents.push(new TestingAgent());
    if (agentConfigs.documentation.enabled) this.agents.push(new DocumentationAgent());
  }

  async reviewCode(changes: CodeChange[]): Promise<ReviewResult[]> {
    const results = await Promise.all(
      this.agents.map(agent => agent.review(changes))
    );

    return results;
  }

  generateSummary(results: ReviewResult[]): string {
    const totalIssues = results.reduce((sum, r) => sum + r.issues.length, 0);
    const avgScore = results.reduce((sum, r) => sum + r.score, 0) / results.length;
    const critical = results.filter(r => r.severity === 'critical').length;

    return `## 代码审查总结

**总体评分**: ${avgScore.toFixed(1)}/100
**发现问题**: ${totalIssues} 个
**严重问题**: ${critical} 个

${results.map(r => `### ${r.agent}\n- 评分: ${r.score}/100\n- ${r.summary}`).join('\n\n')}`;
  }
}
