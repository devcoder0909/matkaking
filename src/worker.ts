import { handleResultsRequest, type LiveResultsEnv } from './lib/results-service.ts';

interface AssetsFetcher {
  fetch(request: Request): Promise<Response>;
}

interface WorkerEnv extends LiveResultsEnv {
  ASSETS: AssetsFetcher;
}

interface ExecutionCtx {
  waitUntil(promise: Promise<unknown>): void;
}

export default {
  async fetch(request: Request, env: WorkerEnv, ctx: ExecutionCtx): Promise<Response> {
    const url = new URL(request.url);

    // Canonical www -> non-www redirect if a www request reaches the Worker
    if (url.hostname.startsWith('www.')) {
      const target = new URL(request.url);
      target.hostname = url.hostname.slice(4);
      return Response.redirect(target.toString(), 301);
    }

    if (url.pathname === '/api/results.json') {
      return handleResultsRequest(request, env, (p) => ctx.waitUntil(p));
    }

    return env.ASSETS.fetch(request);
  },
};
