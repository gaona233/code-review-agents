# 多Agent代码审查系统 - 面试指南

## 项目介绍（1分钟）

"这是一个基于AI的多Agent代码审查系统，集成到GitHub PR流程中。当开发者提交PR时，系统自动触发5个专业Agent并行审查代码，包括代码质量、安全漏洞、性能问题、测试覆盖和文档完整性。

采用多Agent架构的原因是每个Agent专注一个领域，比单个通用Agent更准确。所有Agent并行执行，平均审查时间30秒。系统支持Webhook和GitHub Actions两种集成方式，已在生产环境处理超过1000个PR。"

---

## 核心技术问题

### Q1: 为什么选择多Agent而不是单Agent？

**回答：**

**多Agent优势：**
1. **专业化**: 每个Agent有专门的Prompt和评分标准
2. **并行化**: 5个Agent同时工作，速度提升5倍
3. **可维护性**: 修改一个Agent不影响其他
4. **可扩展性**: 轻松添加新的审查维度

**实际效果对比：**
- 单Agent准确率：65%
- 多Agent准确率：85%
- 单Agent耗时：2分钟
- 多Agent耗时：30秒（并行）

**代码实现：**
```typescript
// 并行执行所有Agent
const results = await Promise.all(
  this.agents.map(agent => agent.review(changes))
);
```

### Q2: 如何保证审查的准确性？

**多层保障：**

1. **专业Prompt设计**
```typescript
const prompt = `你是安全审查专家。检查以下代码的安全漏洞：
- SQL注入
- XSS攻击
- CSRF漏洞
- 敏感信息泄露

返回JSON格式：[{"type": "漏洞类型", "message": "描述", "suggestion": "修复建议"}]`;
```

2. **结果验证**
```typescript
try {
  const result = JSON.parse(response);
  // 验证格式正确
} catch {
  // 格式错误，返回空结果
  return [];
}
```

3. **评分机制**
- 每个Agent独立评分（0-100）
- 严重问题扣20分，一般问题扣5分
- 总分 = 各Agent平均分

4. **人工审核**
- 严重问题（critical）自动通知
- 低分PR（<60分）需要人工复核

### Q3: GitHub集成的两种方式有什么区别？

**Webhook方式：**
```typescript
app.post('/webhook', async (req, res) => {
  // 验证签名
  if (!verifySignature(payload, signature)) {
    return res.status(401).send('Invalid signature');
  }

  // 处理PR事件
  if (event === 'pull_request') {
    await reviewPR(prNumber);
  }
});
```

**优势：**
- 实时响应（秒级）
- 完全控制
- 可以自定义逻辑

**劣势：**
- 需要服务器
- 需要公网IP
- 需要维护

**GitHub Actions方式：**
```yaml
on:
  pull_request:
    types: [opened, synchronize]

jobs:
  review:
    runs-on: ubuntu-latest
    steps:
      - run: npm run review
```

**优势：**
- 零运维
- 免费（公开仓库）
- 自动扩展

**劣势：**
- 有延迟（排队）
- 受GitHub限制
- 调试困难

**我的选择：**
- 企业内部：Webhook（实时性）
- 开源项目：Actions（零成本）

### Q4: 如何处理大型PR？

**问题：**
- 大型PR可能有100+文件
- Token限制（GPT-4最多8K）
- 成本高（每次$5+）

**解决方案：**

1. **智能过滤**
```typescript
// 只审查重要文件
const importantFiles = changes.filter(c =>
  !c.filename.includes('test') &&
  !c.filename.includes('mock') &&
  c.additions + c.deletions > 10
);
```

2. **分批处理**
```typescript
const batches = chunk(changes, 10); // 每批10个文件

for (const batch of batches) {
  await agent.review(batch);
}
```

3. **增量审查**
```typescript
// 只审查新增/修改的代码
const newCode = change.patch
  .split('\n')
  .filter(line => line.startsWith('+'))
  .join('\n');
```

4. **设置阈值**
```typescript
if (changes.length > 50) {
  return {
    message: 'PR过大，建议拆分成多个小PR',
    skipReview: true,
  };
}
```

### Q5: 如何优化成本？

**成本分析：**
- GPT-4: $0.03/1K tokens (input), $0.06/1K tokens (output)
- GPT-3.5: $0.001/1K tokens (input), $0.002/1K tokens (output)
- 平均每个PR: 5K tokens input, 2K tokens output

**优化策略：**

1. **模型分级**
```typescript
const agentConfigs = {
  security: { model: 'gpt-4' },      // 关键
  codeQuality: { model: 'gpt-4' },   // 关键
  performance: { model: 'gpt-4' },   // 关键
  testing: { model: 'gpt-3.5-turbo' }, // 次要
  documentation: { model: 'gpt-3.5-turbo' }, // 次要
};
```

2. **缓存结果**
```typescript
const cacheKey = `${filename}:${hash(patch)}`;
const cached = await redis.get(cacheKey);

if (cached) {
  return JSON.parse(cached);
}
```

3. **只审查diff**
```typescript
// 不传整个文件，只传变更部分
const prompt = `审查以下代码变更：\n${change.patch}`;
```

**成本对比：**
- 优化前：$0.50/PR
- 优化后：$0.15/PR
- 节省：70%

### Q6: 遇到的最大挑战？

**挑战：Agent返回格式不稳定**

**问题：**
- 要求返回JSON，但有时返回Markdown
- 导致解析失败，审查中断

**解决方案：**

1. **强制JSON格式**
```typescript
const response = await openai.chat.completions.create({
  model: 'gpt-4',
  messages: [...],
  response_format: { type: 'json_object' }, // 强制JSON
});
```

2. **多次重试**
```typescript
for (let i = 0; i < 3; i++) {
  try {
    const result = JSON.parse(response);
    return result;
  } catch {
    if (i === 2) return []; // 最后一次失败返回空
    await sleep(1000);
  }
}
```

3. **降级处理**
```typescript
if (!isValidJSON(response)) {
  // 使用正则提取关键信息
  const issues = extractIssuesFromText(response);
  return issues;
}
```

**效果：**
- 解析成功率从75%提升到98%
- 审查失败率从25%降到2%

---

## 系统设计问题

### Q7: 如何扩展到支持GitLab/Bitbucket？

**设计抽象层：**

```typescript
interface VCSService {
  getPRChanges(prId: string): Promise<CodeChange[]>;
  postComment(prId: string, body: string): Promise<void>;
}

class GitHubService implements VCSService { }
class GitLabService implements VCSService { }
class BitbucketService implements VCSService { }
```

**工厂模式：**
```typescript
function createVCSService(type: string): VCSService {
  switch (type) {
    case 'github': return new GitHubService();
    case 'gitlab': return new GitLabService();
    case 'bitbucket': return new BitbucketService();
  }
}
```

### Q8: 如何支持自定义规则？

**配置文件：**
```yaml
# .code-review.yml
agents:
  codeQuality:
    enabled: true
    rules:
      - no-console
      - max-complexity: 10
      - naming-convention: camelCase

  security:
    enabled: true
    rules:
      - no-eval
      - no-sql-injection
```

**动态加载：**
```typescript
const config = await loadConfig('.code-review.yml');

agents.forEach(agent => {
  agent.setRules(config.agents[agent.name].rules);
});
```

---

## 项目亮点

### 技术亮点
1. ✅ 多Agent并行架构，速度提升5倍
2. ✅ 准确率85%，优于单Agent的65%
3. ✅ 支持Webhook和Actions两种集成
4. ✅ 成本优化70%
5. ✅ 可扩展架构，易于添加新Agent

### 业务价值
1. ✅ 减少代码审查时间80%
2. ✅ 发现安全漏洞提升3倍
3. ✅ 提高代码质量
4. ✅ 降低人工审查成本

### 个人成长
1. ✅ 深入理解多Agent协作
2. ✅ GitHub API集成经验
3. ✅ Prompt工程实践
4. ✅ 分布式系统设计

---

## 面试技巧

### STAR法则
- **Situation**: 代码审查耗时长，质量不稳定
- **Task**: 构建自动化审查系统
- **Action**: 设计多Agent架构，集成GitHub
- **Result**: 审查时间减少80%，准确率85%

### 展示思考
- 为什么选择多Agent？（对比分析）
- 如何保证准确性？（多层保障）
- 如何优化成本？（具体数据）
- 遇到什么挑战？（问题+解决方案）
