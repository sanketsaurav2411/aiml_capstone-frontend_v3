import crypto from 'node:crypto'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

function emitFeLog({ stage = 'FE_TRACE', flow = 'FRONTEND', reqId = '-', level = 'INFO', message, data }) {
  const paddedLevel = String(level).padEnd(5, ' ')
  const paddedStage = String(stage).padEnd(9, ' ')
  const paddedFlow = String(flow).padEnd(22, ' ')
  const prefix = `[${paddedLevel}] [${reqId}] [${paddedStage}] [${paddedFlow}]`
  const lines = [`${prefix} ${message}`]

  if (data !== undefined) {
    const formatted =
      typeof data === 'object' && data !== null ? JSON.stringify(data, null, 2) : String(data)
    for (const line of formatted.split(/\r?\n/)) {
      lines.push(`${prefix}   ${line}`)
    }
  }

  process.stdout.write(`${lines.join('\n')}\n`)
}

function uiTracePlugin() {
  return {
    name: 'tariffflow-ui-trace',
    configureServer(server) {
      server.middlewares.use('/__fe_trace', (req, res, next) => {
        if (req.method !== 'POST') {
          next()
          return
        }

        const chunks = []
        req.on('data', (chunk) => chunks.push(chunk))
        req.on('end', () => {
          try {
            const payload = JSON.parse(Buffer.concat(chunks).toString('utf-8') || '{}')
            emitFeLog({
              stage: payload.stage || 'UI_EVT',
              flow: payload.flow || 'BROWSER -> FRONTEND',
              reqId: payload.reqId || '-',
              level: payload.level || 'INFO',
              message: payload.message || 'UI event',
              data: payload.data,
            })
          } catch {
            // Ignore malformed client trace payloads.
          }
          res.statusCode = 204
          res.end()
        })
      })
    },
  }
}

function createApiProxyConfig() {
  const startTimes = new WeakMap()

  return {
    target: 'http://127.0.0.1:4000',
    changeOrigin: true,
    configure(proxy) {
      proxy.on('proxyReq', (proxyReq, req) => {
        const reqId = req.headers['x-request-id'] || `fe-${crypto.randomBytes(4).toString('hex')}`
        if (!req.headers['x-request-id']) {
          proxyReq.setHeader('x-request-id', reqId)
          req.headers['x-request-id'] = reqId
        }
        startTimes.set(req, process.hrtime.bigint())
        emitFeLog({
          stage: 'FE_PROXY',
          flow: 'FRONTEND -> BACKEND',
          reqId,
          message: `${req.method} ${req.url} -> http://127.0.0.1:4000${req.url} (contentType=${req.headers['content-type'] || '-'}, contentLength=${req.headers['content-length'] || 0})`,
        })
      })

      proxy.on('proxyRes', (proxyRes, req) => {
        const reqId = req.headers['x-request-id'] || '-'
        const started = startTimes.get(req)
        const elapsedMs = started ? (Number(process.hrtime.bigint() - started) / 1e6).toFixed(1) : '?'
        emitFeLog({
          stage: 'FE_PROXY',
          flow: 'BACKEND -> FRONTEND',
          reqId,
          level: proxyRes.statusCode >= 400 ? 'ERROR' : 'INFO',
          message: `HTTP ${proxyRes.statusCode} ${req.method} ${req.url} in ${elapsedMs}ms`,
        })
      })

      proxy.on('error', (err, req) => {
        const reqId = req?.headers?.['x-request-id'] || '-'
        emitFeLog({
          stage: 'PROXY_ERR',
          flow: 'FRONTEND -> BACKEND',
          reqId,
          level: 'ERROR',
          message: `Proxy error for ${req?.method || '?'} ${req?.url || '?'}: ${err.message}`,
        })
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), uiTracePlugin()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    allowedHosts: true,
    headers: {
      'Cross-Origin-Opener-Policy': 'same-origin-allow-popups',
    },
    proxy: {
      '/api': createApiProxyConfig(),
      '/health': createApiProxyConfig(),
    },
  },
})
