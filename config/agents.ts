export interface AgentConfig {
  name: string;
  enabled: boolean;
  priority: number;
  model: string;
}

export const agentConfigs: Record<string, AgentConfig> = {
  codeQuality: {
    name: 'Code Quality Agent',
    enabled: true,
    priority: 1,
    model: 'gpt-4',
  },
  security: {
    name: 'Security Agent',
    enabled: true,
    priority: 2,
    model: 'gpt-4',
  },
  performance: {
    name: 'Performance Agent',
    enabled: true,
    priority: 3,
    model: 'gpt-4',
  },
  testing: {
    name: 'Testing Agent',
    enabled: true,
    priority: 4,
    model: 'gpt-3.5-turbo',
  },
  documentation: {
    name: 'Documentation Agent',
    enabled: true,
    priority: 5,
    model: 'gpt-3.5-turbo',
  },
};
