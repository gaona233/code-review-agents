export interface ReviewResult {
  agent: string;
  severity: 'critical' | 'warning' | 'info';
  issues: Issue[];
  summary: string;
  score: number;
}

export interface Issue {
  file: string;
  line?: number;
  type: string;
  message: string;
  suggestion?: string;
}

export interface CodeChange {
  filename: string;
  patch: string;
  additions: number;
  deletions: number;
}

export abstract class BaseAgent {
  abstract name: string;
  abstract review(changes: CodeChange[]): Promise<ReviewResult>;
}
