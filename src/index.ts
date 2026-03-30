import dotenv from 'dotenv';
import { GitHubService } from './services/github';
import { AgentOrchestrator } from './services/orchestrator';

dotenv.config();

async function main() {
  const args = process.argv.slice(2);
  const [owner, repo, prNumber] = args;

  if (!owner || !repo || !prNumber) {
    console.error('Usage: npm run review <owner> <repo> <pr_number>');
    process.exit(1);
  }

  const githubService = new GitHubService(process.env.GITHUB_TOKEN!);
  const orchestrator = new AgentOrchestrator();

  console.log(`Reviewing PR #${prNumber} in ${owner}/${repo}`);

  const changes = await githubService.getPRChanges(owner, repo, parseInt(prNumber));
  const results = await orchestrator.reviewCode(changes);
  const summary = orchestrator.generateSummary(results);

  console.log(summary);

  await githubService.postComment(owner, repo, parseInt(prNumber), summary);
  console.log('Review posted to GitHub');
}

main().catch(console.error);
