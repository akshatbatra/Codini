import type { APIRoute } from 'astro';
import {
  createAgentTaskJob,
  isAgentRole,
  type AgentTaskReference,
} from '../../lib/agentTaskJobs';
import { parseGitHubRepoUrl } from '../../lib/githubDocsStore';

type CliAgentResponse = {
  success: boolean;
  error?: string;
  jobId?: string;
  requestId?: string;
  status?: string;
};

const cliAgentBaseUrl = import.meta.env.AGENT_SERVICE_BASE_URL;

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  const requestId = createRequestId();
  const body = await request.json().catch(() => null);
  const repoUrl = typeof body?.repoUrl === 'string' ? body.repoUrl.trim() : '';
  const githubUsername = typeof body?.githubUsername === 'string' ? body.githubUsername.trim() : '';
  const githubToken = typeof body?.githubToken === 'string' ? body.githubToken.trim() : '';
  const role = typeof body?.role === 'string' ? body.role.trim().toLowerCase() : '';
  const title = typeof body?.title === 'string' ? body.title.trim() : '';
  const spec = typeof body?.spec === 'string' ? body.spec.trim() : '';
  const references = normalizeReferences(body?.references);

  if (!parseGitHubRepoUrl(repoUrl)) {
    return json({ success: false, error: 'Enter a valid GitHub repository URL.' }, 400);
  }

  if (!isAgentRole(role)) {
    return json({ success: false, error: 'Choose a valid CLI agent.' }, 400);
  }

  if (!title || !spec) {
    return json({ success: false, error: 'Task title and detailed plan are required.' }, 400);
  }

  if (!cliAgentBaseUrl) {
    return json({ success: false, error: 'AGENT_SERVICE_BASE_URL is not configured.' }, 500);
  }

  // Fetch custom prompt if available
  let roleInstruction = '';
  try {
    const promptResponse = await fetch(`${new URL(request.url).origin}/api/agent-prompts?role=${role}&repoUrl=${encodeURIComponent(repoUrl)}`);
    if (promptResponse.ok) {
      const promptResult = await promptResponse.json();
      if (promptResult.success && promptResult.prompt) {
        roleInstruction = promptResult.prompt;
      }
    }
  } catch {
    // Fall back to default if custom prompt fetch fails
  }

  const prompt = buildAgentPrompt({
    repoUrl,
    githubUsername,
    role,
    title,
    spec,
    references,
    customRoleInstruction: roleInstruction,
  });

  try {
    const cliAgentResponse = await fetch(`${cliAgentBaseUrl}/api/execute`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, githubToken }),
    });

    if (!cliAgentResponse.ok) {
      const responseBody = await cliAgentResponse.text().catch(() => '');
      return json(
        {
          success: false,
          error: responseBody || `CLI agent server returned ${cliAgentResponse.status}.`,
          requestId,
        },
        502
      );
    }

    const result = (await cliAgentResponse.json()) as CliAgentResponse;

    if (!result.success || !result.jobId) {
      return json(
        {
          success: false,
          error: result.error || 'CLI agent could not start this task.',
          requestId,
          cliAgentRequestId: result.requestId,
        },
        502
      );
    }

    const job = createAgentTaskJob({
      repoUrl,
      githubUsername,
      githubToken,
      role,
      title,
      cliAgentJobId: result.jobId,
      cliAgentRequestId: result.requestId,
    });

    return json({
      success: true,
      jobId: job.id,
      status: job.status,
      requestId,
      cliAgentRequestId: result.requestId,
    }, 202);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'CLI agent task dispatch failed.';
    return json({ success: false, error: message, requestId }, 500);
  }
};

function normalizeReferences(value: unknown): AgentTaskReference[] {
  if (!Array.isArray(value)) return [];

  return value
    .map((item) => ({
      title: typeof item?.title === 'string' ? item.title.trim() : '',
      path: typeof item?.path === 'string' ? item.path.trim() : '',
      heading: typeof item?.heading === 'string' ? item.heading.trim() : undefined,
      excerpt: typeof item?.excerpt === 'string' ? item.excerpt.trim() : undefined,
    }))
    .filter((item) => item.title && item.path)
    .slice(0, 12);
}

function buildAgentPrompt(input: {
  repoUrl: string;
  githubUsername: string;
  role: string;
  title: string;
  spec: string;
  references: AgentTaskReference[];
  customRoleInstruction?: string;
}) {
  // Use custom instruction if provided, otherwise fall back to defaults
  const roleInstruction = input.customRoleInstruction || {
    implementor: `You are the Implementor agent. Focus on complete, production-quality feature implementation.

# EXECUTION REQUIREMENTS
- Use the attached generated documentation references as the first source of architectural context.
- Use GitHub and MCP tools available in the cloud environment for repository work.
- Make concrete progress; do not stop after restating a plan.
- Follow the behavior implied by your agent role.
- IMPORTANT: When code changes are made, you MUST create a new branch and open a pull request. DO NOT commit directly to the default branch.
- Create a descriptive branch name based on the task (e.g., "agent/implement-feature-name").
- In the pull request description, include a summary of changes, verification performed, and any relevant context.
- Return a concise completion summary with the pull request URL, changed files, verification performed, and any blockers.`,
    designer: `You are the Designer agent. Focus on UI quality, interaction polish, responsive layout, and visual consistency.

# EXECUTION REQUIREMENTS
- Use the attached generated documentation references as the first source of architectural context.
- Use GitHub and MCP tools available in the cloud environment for repository work.
- Make concrete progress; do not stop after restating a plan.
- Follow the behavior implied by your agent role.
- IMPORTANT: When code changes are made, you MUST create a new branch and open a pull request. DO NOT commit directly to the default branch.
- Create a descriptive branch name based on the task (e.g., "agent/design-feature-name").
- In the pull request description, include a summary of changes, verification performed, and any relevant context.
- Return a concise completion summary with the pull request URL, changed files, verification performed, and any blockers.`,
    debugger: `You are the Debugger agent. Focus on reproducing, isolating, and fixing defects with targeted verification.

# EXECUTION REQUIREMENTS
- Use the attached generated documentation references as the first source of architectural context.
- Use GitHub and MCP tools available in the cloud environment for repository work.
- Make concrete progress; do not stop after restating a plan.
- Follow the behavior implied by your agent role.
- IMPORTANT: When code changes are made, you MUST create a new branch and open a pull request. DO NOT commit directly to the default branch.
- Create a descriptive branch name based on the task (e.g., "agent/fix-bug-name").
- In the pull request description, include a summary of changes, verification performed, and any relevant context.
- Return a concise completion summary with the pull request URL, changed files, verification performed, and any blockers.`,
    reviewer: `You are the Reviewer agent. Focus on finding gaps, regressions, risks, missing tests, and actionable review findings.

# EXECUTION REQUIREMENTS
- Use the attached generated documentation references as the first source of architectural context.
- Use GitHub and MCP tools available in the cloud environment for repository work.
- Make concrete progress; do not stop after restating a plan.
- Follow the behavior implied by your agent role.
- IMPORTANT: When code changes are made, you MUST create a new branch and open a pull request. DO NOT commit directly to the default branch.
- Create a descriptive branch name based on the task (e.g., "agent/review-improvements").
- In the pull request description, include a summary of changes, verification performed, and any relevant context.
- Return a concise completion summary with the pull request URL, changed files, verification performed, and any blockers.`,
  }[input.role] || '';

  const userContext = input.githubUsername ? `The requesting GitHub username is ${input.githubUsername}.` : '';
  const references = input.references.length
    ? input.references
        .map((ref, index) => {
          const heading = ref.heading ? `#${ref.heading}` : '';
          const excerpt = ref.excerpt ? `\nExcerpt: ${ref.excerpt}` : '';
          return `${index + 1}. ${ref.title} (${ref.path}${heading})${excerpt}`;
        })
        .join('\n')
    : 'No generated documentation references were attached.';

  return `
${roleInstruction} ${userContext}

# TARGET REPOSITORY
${input.repoUrl}

# TASK
${input.title}

# ATTACHED GENERATED CONTEXT
${references}

# USER SPEC
${input.spec}
`;
}

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function createRequestId() {
  return `task-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}
