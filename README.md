# 多Agent代码审查系统

基于AI的多Agent代码审查系统，自动集成GitHub PR流程。

## 架构设计

```
┌─────────────┐
│  GitHub PR  │
└──────┬──────┘
       │
       ▼
┌──────────────┐
│   Webhook    │
└──────┬───────┘
       │
       ▼
┌──────────────────────┐
│ Agent Orchestrator   │
└──────┬───────────────┘
       │
   ┌───┴────┬─────────┬──────────┬──────────┐
   │        │         │          │          │
┌──▼───┐ ┌─▼────┐ ┌──▼─────┐ ┌──▼────┐ ┌──▼────┐
│Code  │ │Security│ │Perf   │ │Test  │ │Doc   │
│Quality│ │Agent  │ │Agent  │ │Agent │ │Agent │
└──┬───┘ └─┬────┘ └──┬─────┘ └──┬───┘ └──┬───┘
   │       │         │          │        │
   └───────┴─────────┴──────────┴────────┘
                     │
                     ▼
              ┌─────────────┐
              │ GitHub Comment│
              └─────────────┘
```

## Agent职责

- **Code Quality Agent**: 检查代码复杂度、命名规范、最佳实践
- **Security Agent**: 检测SQL注入、XSS、CSRF等安全漏洞
- **Performance Agent**: 分析性能瓶颈、内存泄漏
- **Testing Agent**: 评估测试覆盖率、建议测试用例
- **Documentation Agent**: 检查注释和文档完整性

## 快速开始

### 1. 安装依赖
```bash
npm install
```

### 2. 配置环境变量
```bash
cp .env.example .env
# 编辑.env填入API密钥
```

### 3. 运行方式

**方式一：Webhook服务**
```bash
npm run webhook
```

**方式二：GitHub Actions**
- 将`.github/workflows/review.yml`添加到仓库
- 配置Secrets: `OPENAI_API_KEY`

**方式三：手动运行**
```bash
npm run review <owner> <repo> <pr_number>
```

## GitHub集成

### Webhook配置
1. 进入仓库Settings > Webhooks
2. 添加Webhook URL: `https://your-domain.com/webhook`
3. 选择事件: Pull requests
4. 设置Secret

### Actions配置
1. 添加Secret: `OPENAI_API_KEY`
2. 推送代码，自动触发审查

## 技术栈

- Node.js + TypeScript
- OpenAI GPT-4
- GitHub API (Octokit)
- Express (Webhook)

## 文档

- [架构设计](./docs/ARCHITECTURE.md) - 系统架构、技术选型、核心实现
- [部署指南](./docs/DEPLOYMENT.md) - Webhook、Actions、Docker部署
- [面试指南](./docs/INTERVIEW_GUIDE.md) - 常见面试问题及回答技巧

## 示例输出

```markdown
## 代码审查总结

**总体评分**: 82.0/100
**发现问题**: 12 个
**严重问题**: 1 个

### Code Quality Agent
- 评分: 85/100
- 发现 3 个代码质量问题

### Security Agent
- 评分: 75/100
- 发现 2 个安全问题（1 个严重）

### Performance Agent
- 评分: 90/100
- 发现 1 个性能问题

### Testing Agent
- 评分: 80/100
- 发现 4 个测试相关问题

### Documentation Agent
- 评分: 80/100
- 发现 2 个文档问题
```
