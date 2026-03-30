import { Octokit } from '@octokit/rest';
import { CodeChange } from '../agents/base';

export class GitHubService {
  private octokit: Octokit;

  constructor(token: string) {
    this.octokit = new Octokit({ auth: token });
  }

  async getPRChanges(owner: string, repo: string, prNumber: number): Promise<CodeChange[]> {
    const { data: files } = await this.octokit.pulls.listFiles({
      owner,
      repo,
      pull_number: prNumber,
    });

    return files.map(file => ({
      filename: file.filename,
      patch: file.patch || '',
      additions: file.additions,
      deletions: file.deletions,
    }));
  }

  async postComment(owner: string, repo: string, prNumber: number, body: string) {
    await this.octokit.issues.createComment({
      owner,
      repo,
      issue_number: prNumber,
      body,
    });
  }
}
