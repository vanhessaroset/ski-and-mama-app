import { handleRequest } from '../server.mjs'

export default async function handler(req, res) {
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`)
  if (url.pathname === '/api' || url.pathname.startsWith('/api/')) {
    const stripped = url.pathname === '/api' ? '/' : url.pathname.slice('/api'.length) || '/'
    req.url = `${stripped}${url.search}`
  }
  await handleRequest(req, res)
}
