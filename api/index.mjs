import { app } from '../server/dist/app.js';

export default function handler(req, res) {
  const parsed = new URL(req.url || '/', 'http://localhost');
  const rewrittenPath = parsed.searchParams.get('__path');
  if (rewrittenPath !== null) {
    parsed.searchParams.delete('__path');
    const remainingQs = parsed.searchParams.toString();
    req.url = `/api/${rewrittenPath}${remainingQs ? `?${remainingQs}` : ''}`;
  }
  return app(req, res);
}
