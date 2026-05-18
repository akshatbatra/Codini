import type { APIRoute } from 'astro';
import { parseGitHubRepoUrl, readGitHubFile } from '../../lib/githubDocsStore';

type CliAgentJobResponse = {
  success: boolean;
  jobId?: string;
  requestId?: string;
  status?: 'queued' | 'running' | 'completed' | 'failed';
  output?: string;
  error?: string;
  errorTail?: string;
  outputTail?: string;
  exitCode?: number;
  signal?: string;
};

const cliAgentBaseUrl = import.meta.env.AGENT_SERVICE_BASE_URL;
const testFilePath = 'AGENT_COMMIT_TEST.md';

export const prerender = false;

export const GET: APIRoute = async ({ request }) => {
  const requestId = createRequestId();
  const url = new URL(request.url);
  const jobId = url.searchParams.get('jobId') || '';
  const repoUrl = url.searchParams.get('repoUrl') || '';
  const githubToken = readBearerToken(request);
  const repoPath = parseGitHubRepoUrl(repoUrl);

  if (!jobId) {
    return json({ success: false, status: 'failed', error: 'Missing jobId.', requestId }, 400);
  }

  if (!repoPath) {
    return json({ success: false, status: 'failed', error: 'Missing or invalid repoUrl.', requestId }, 400);
  }

  if (!githubToken) {
    return json({ success: false, status: 'failed', error: 'Missing GitHub token.', requestId }, 400);
  }

  if (!cliAgentBaseUrl) {
    return json({ success: false, status: 'failed', error: 'AGENT_SERVICE_BASE_URL is not configured.', requestId }, 500);
  }

  try {
    const cliAgentResponse = await fetch(`${cliAgentBaseUrl}/api/execute/${encodeURIComponent(jobId)}`);

    if (!cliAgentResponse.ok) {
      const responseBody = await cliAgentResponse.text().catch(() => '');

      return json(
        {
          success: false,
          status: 'failed',
          error: responseBody || `CLI agent job status returned ${cliAgentResponse.status}.`,
          requestId,
        },
        502
      );
    }

    const cliAgentJob = (await cliAgentResponse.json()) as CliAgentJobResponse;

    if (cliAgentJob.status === 'queued' || cliAgentJob.status === 'running') {
      return json({
        success: true,
        status: cliAgentJob.status,
        jobId,
        requestId,
        cliAgentRequestId: cliAgentJob.requestId,
      });
    }

    if (!cliAgentJob.success || cliAgentJob.status === 'failed') {
      return json(
        {
          success: false,
          status: 'failed',
          error: cliAgentJob.error || cliAgentJob.output || 'CLI agent could not complete the commit access test.',
          outputTail: cliAgentJob.outputTail || tail(cliAgentJob.output),
          errorTail: cliAgentJob.errorTail || tail(cliAgentJob.error),
          requestId,
          cliAgentRequestId: cliAgentJob.requestId,
        },
        502
      );
    }

    try {
      const committedFile = await readGitHubFile(repoPath.owner, repoPath.repo, testFilePath, githubToken);

      return json({
        success: true,
        status: 'completed',
        jobId,
        requestId,
        cliAgentRequestId: cliAgentJob.requestId,
        testFilePath,
        fileUrl: `${repoUrl.replace(/\/$/, '')}/blob/HEAD/${testFilePath}`,
        outputTail: cliAgentJob.outputTail || tail(cliAgentJob.output),
        committedFileTail: tail(committedFile, 1000),
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : `Could not verify ${testFilePath}.`;

      return json(
        {
          success: false,
          status: 'failed',
          error: `CLI agent exited successfully, but the app could not verify ${testFilePath} on GitHub: ${message}`,
          outputTail: cliAgentJob.outputTail || tail(cliAgentJob.output),
          requestId,
          cliAgentRequestId: cliAgentJob.requestId,
        },
        502
      );
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Commit access status check failed.';

    return json({ success: false, status: 'failed', error: message, requestId }, 500);
  }
};

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
    },
  });
}

function createRequestId() {
  return `commit-test-status-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function readBearerToken(request: Request) {
  const authorization = request.headers.get('authorization') || '';
  const match = authorization.match(/^Bearer\s+(.+)$/i);
  return match?.[1]?.trim() || '';
}

function tail(value = '', maxLength = 4000) {
  return value.length > maxLength ? value.slice(-maxLength) : value;
}
