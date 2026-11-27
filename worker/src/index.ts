import { handleResultsRequest, type LiveResultsEnv } from '../../src/lib/results-service.ts';

interface ExecutionCtx {
  waitUntil(promise: Promise<unknown>): void;
}

export default {
  async fetch(request: Request, env: LiveResultsEnv, ctx: ExecutionCtx): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname.endsWith('/api/results.json')) {
      return handleResultsRequest(request, env, (p) => ctx.waitUntil(p));
    }
    return new Response(JSON.stringify({ error: 'Not found' }), {
      status: 404,
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    });
  },
};
