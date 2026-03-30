# 部署指南

## 一、Webhook部署

### 1.1 服务器准备

**要求：**
- Node.js 18+
- 公网IP或域名
- 2GB内存

### 1.2 部署步骤

```bash
# 1. 克隆代码
git clone <repo>
cd code-review-agents

# 2. 安装依赖
npm install

# 3. 配置环境变量
cp .env.example .env
# 编辑.env文件

# 4. 构建
npm run build

# 5. 启动服务
npm run webhook
```

### 1.3 使用PM2管理

```bash
# 安装PM2
npm install -g pm2

# 启动服务
pm2 start dist/webhook.js --name code-review

# 查看日志
pm2 logs code-review

# 开机自启
pm2 startup
pm2 save
```

### 1.4 Nginx配置

```nginx
server {
  listen 80;
  server_name review.example.com;

  location /webhook {
    proxy_pass http://localhost:3002;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
  }
}
```

### 1.5 配置GitHub Webhook

1. 进入仓库 Settings > Webhooks
2. 添加Webhook
   - URL: `https://review.example.com/webhook`
   - Content type: `application/json`
   - Secret: 填入`.env`中的`GITHUB_WEBHOOK_SECRET`
   - Events: 选择 `Pull requests`
3. 保存

---

## 二、GitHub Actions部署

### 2.1 添加工作流文件

已包含在`.github/workflows/review.yml`

### 2.2 配置Secrets

1. 进入仓库 Settings > Secrets and variables > Actions
2. 添加以下Secrets：
   - `OPENAI_API_KEY`: OpenAI API密钥

### 2.3 测试

创建一个PR，查看Actions标签页，应该看到工作流运行。

---

## 三、Docker部署

### 3.1 Dockerfile

```dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .
RUN npm run build

EXPOSE 3002

CMD ["npm", "run", "webhook"]
```

### 3.2 docker-compose.yml

```yaml
version: '3.8'

services:
  code-review:
    build: .
    ports:
      - "3002:3002"
    environment:
      - GITHUB_TOKEN=${GITHUB_TOKEN}
      - GITHUB_WEBHOOK_SECRET=${GITHUB_WEBHOOK_SECRET}
      - OPENAI_API_KEY=${OPENAI_API_KEY}
    restart: unless-stopped
```

### 3.3 启动

```bash
docker-compose up -d
```

---

## 四、监控和日志

### 4.1 日志查看

```bash
# PM2
pm2 logs code-review

# Docker
docker-compose logs -f
```

### 4.2 健康检查

```bash
curl http://localhost:3002/health
```

---

## 五、故障排查

### 5.1 Webhook未触发

- 检查GitHub Webhook配置
- 查看Recent Deliveries
- 验证签名是否正确

### 5.2 审查失败

- 检查OpenAI API密钥
- 查看日志错误信息
- 验证GitHub Token权限

### 5.3 性能问题

- 增加服务器资源
- 启用缓存
- 限制并发数
