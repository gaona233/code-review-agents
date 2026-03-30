# 多Agent代码审查系统 - 技术文档

## 一、系统架构

### 1.1 整体设计

多Agent代码审查系统采用分布式Agent架构，每个Agent专注于特定的审查维度。

**核心组件：**
- **Agent Orchestrator**: 协调器，管理所有Agent的执行
- **GitHub Service**: GitHub API集成，获取PR信息
- **Webhook Server**: 接收GitHub事件
- **5个专业Agent**: 各司其职的审查Agent

### 1.2 工作流程

```
1. GitHub PR创建/更新
   ↓
2. Webhook触发 / GitHub Actions运行
   ↓
3. 获取PR代码变更
   ↓
4. Agent Orchestrator分发任务
   ↓
5. 各Agent并行审查
   ↓
6. 汇总结果生成报告
   ↓
7. 发布评论到PR
```

### 1.3 Agent设计

每个Agent继承自`BaseAgent`，实现`review()`方法：

```typescript
abstract class BaseAgent {
  abstract name: string;
  abstract review(changes: CodeChange[]): Promise<ReviewResult>;
}
```

**Agent列表：**
1. **Code Quality Agent** - 代码质量（GPT-4）
2. **Security Agent** - 安全审查（GPT-4）
3. **Performance Agent** - 性能分析（GPT-4）
4. **Testing Agent** - 测试覆盖（GPT-3.5）
5. **Documentation Agent** - 文档检查（GPT-3.5）

---

## 二、技术选型

### 2.1 为什么选择多Agent架构？

**优势：**
- **专业化**: 每个Agent专注一个领域，提高准确性
- **并行化**: 多个Agent同时工作，提升效率
- **可扩展**: 轻松添加新的审查维度
- **可配置**: 可以启用/禁用特定Agent

**对比单Agent：**
| 维度 | 单Agent | 多Agent |
|------|---------|---------|
| 准确性 | 中等 | 高 |
| 速度 | 慢（串行） | 快（并行） |
| 可维护性 | 低 | 高 |
| 成本 | 低 | 中等 |

### 2.2 GitHub集成方式

**方式一：Webhook**
- 实时响应PR事件
- 需要公网服务器
- 适合企业内部部署

**方式二：GitHub Actions**
- 无需服务器
- GitHub托管运行
- 适合开源项目

---

## 三、核心实现

### 3.1 Agent Orchestrator

协调器负责：
1. 初始化所有启用的Agent
2. 并行执行审查任务
3. 汇总结果生成报告

```typescript
async reviewCode(changes: CodeChange[]): Promise<ReviewResult[]> {
  const results = await Promise.all(
    this.agents.map(agent => agent.review(changes))
  );
  return results;
}
```

### 3.2 Prompt工程

每个Agent使用专门设计的Prompt：

**Code Quality Agent:**
```
检查：代码复杂度、命名规范、代码重复、最佳实践
返回JSON格式的问题列表
```

**Security Agent:**
```
检查：SQL注入、XSS、CSRF、敏感信息泄露
标注严重级别（critical/warning）
```

### 3.3 结果评分

每个Agent返回0-100分：
- 100分：无问题
- 80-99分：轻微问题
- 60-79分：中等问题
- <60分：严重问题

总体评分 = 所有Agent平均分

---

## 四、部署方案

### 4.1 Webhook部署

**步骤：**
1. 部署Node.js服务到服务器
2. 配置Nginx反向代理
3. 设置GitHub Webhook
4. 配置环境变量

**Nginx配置：**
```nginx
location /webhook {
  proxy_pass http://localhost:3002;
  proxy_set_header X-Real-IP $remote_addr;
}
```

### 4.2 GitHub Actions部署

**步骤：**
1. 添加`.github/workflows/review.yml`
2. 配置Repository Secrets
3. 推送代码自动触发

**优势：**
- 零运维成本
- 自动扩展
- 与GitHub深度集成

---

## 五、优化方案

### 5.1 性能优化

**并行执行：**
```typescript
// 所有Agent并行运行
await Promise.all(agents.map(a => a.review(changes)));
```

**缓存策略：**
- 缓存相同文件的审查结果
- 只审查变更的代码

**批处理：**
- 合并多个小文件一起审查
- 减少API调用次数

### 5.2 成本优化

**模型选择：**
- 关键Agent（安全、质量）用GPT-4
- 次要Agent（测试、文档）用GPT-3.5

**Token优化：**
- 只传递代码diff，不传递完整文件
- 限制单次审查的代码量

**预估成本：**
- 每次PR审查：$0.10 - $0.50
- 月成本（100个PR）：$10 - $50

### 5.3 准确性优化

**Few-Shot Learning：**
```typescript
const examples = `
示例1：
代码：for(let i=0;i<arr.length;i++)
问题：可以使用forEach或map
建议：arr.forEach(item => ...)
`;
```

**结果验证：**
- 检查返回的JSON格式
- 过滤低置信度结果
- 人工审核严重问题

---

## 六、扩展功能

### 6.1 自定义Agent

添加新Agent只需3步：

```typescript
// 1. 创建Agent类
class CustomAgent extends BaseAgent {
  name = 'Custom Agent';
  async review(changes) {
    // 实现审查逻辑
  }
}

// 2. 注册到配置
agentConfigs.custom = {
  name: 'Custom Agent',
  enabled: true,
  priority: 6,
  model: 'gpt-4',
};

// 3. 添加到Orchestrator
this.agents.push(new CustomAgent());
```

### 6.2 多语言支持

检测代码语言，使用专门的Prompt：

```typescript
const language = detectLanguage(filename);
const prompt = languagePrompts[language] || defaultPrompt;
```

### 6.3 自动修复

Agent不仅指出问题，还生成修复代码：

```typescript
interface Issue {
  message: string;
  suggestion: string;
  fixCode?: string; // 自动修复代码
}
```

---

## 七、监控和日志

### 7.1 日志记录

```typescript
logger.info('PR Review Started', {
  owner,
  repo,
  prNumber,
  filesChanged: changes.length,
});
```

### 7.2 性能监控

记录每个Agent的执行时间：

```typescript
const start = Date.now();
const result = await agent.review(changes);
const duration = Date.now() - start;

metrics.record('agent.duration', duration, { agent: agent.name });
```

### 7.3 错误处理

```typescript
try {
  await agent.review(changes);
} catch (error) {
  logger.error('Agent failed', { agent: agent.name, error });
  // 继续执行其他Agent
}
```

---

## 八、最佳实践

### 8.1 Prompt设计
- 明确输出格式（JSON）
- 提供示例（Few-Shot）
- 限制输出长度

### 8.2 Agent设计
- 单一职责原则
- 独立运行，互不依赖
- 统一的接口

### 8.3 错误处理
- 优雅降级
- 详细日志
- 重试机制

### 8.4 安全性
- 验证Webhook签名
- 限制API调用频率
- 不在日志中记录敏感信息
