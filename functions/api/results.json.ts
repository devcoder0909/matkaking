import { handleResultsRequest, type LiveResultsEnv } from '../../src/lib/results-service.ts';

interface PagesContext {
  request: Request;
  env: LiveResultsEnv;
  waitUntil: (promise: Promise<unknown>) => void;
}

export const onRequest = async (context: PagesContext): Promise<Response> => {
  return handleResultsRequest(context.request, context.env, context.waitUntil);
};
