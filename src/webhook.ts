import express from 'express';
import crypto from 'crypto';
import dotenv from 'dotenv';
import { GitHubService } from './services/github';
import { AgentOrchestrator } from './services/orchestrator';

dotenv.config();

const app = express();
app.use(express.json());

const githubService = new GitHubService(process.env.GITHUB_TOKEN!);
const orchestrator = new AgentOrchestrator();

function verifySignature(payload: string, signature: string): boolean {
  const hmac = crypto.createHmac('sha256', process.env.GITHUB_WEBHOOK_SECRET!);
  const digest = 'sha256=' + hmac.update(payload).digest('hex');
  return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(digest));
}

app.post('/webhook', async (req, res) => {
  const signature = req.headers['x-hub-signature-256'] as string;
  const payload = JSON.stringify(req.body);

  if (!verifySignature(payload, signature)) {
    return res.status(401).send('Invalid signature');
  }

  const event = req.headers['x-github-event'];

  if (event === 'pull_request' && req.body.action === 'opened') {
    const { pull_request, repository } = req.body;
    const owner = repository.owner.login;
    const repo = repository.name;
    const prNumber = pull_request.number;

    console.log(`Processing PR #${prNumber} in ${owner}/${repo}`);

    try {
      const changes = await githubService.getPRChanges(owner, repo, prNumber);
      const results = await orchestrator.reviewCode(changes);
      const summary = orchestrator.generateSummary(results);

      await githubService.postComment(owner, repo, prNumber, summary);

      res.status(200).send('Review completed');
    } catch (error) {
      console.error('Error:', error);
      res.status(500).send('Review failed');
    }
  } else {
    res.status(200).send('Event ignored');
  }
});

const PORT = process.env.PORT || 3002;
app.listen(PORT, () => {
  console.log(`Webhook server running on port ${PORT}`);
});
