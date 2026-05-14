import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import fs from 'fs'
import path from 'path'
import { WebSocketServer } from 'ws'
import chokidar from 'chokidar'

const rootDir = process.cwd()

const fileSystemPlugin = () => ({
  name: 'file-system-plugin',
  configureServer(server: any) {
    const wss = new WebSocketServer({ noServer: true })
    server.httpServer.on('upgrade', (request: any, socket: any, head: any) => {
      if (request.url === '/fs-ws') {
        wss.handleUpgrade(request, socket, head, (ws: any) => {
          wss.emit('connection', ws, request)
        })
      }
    })

    const watcher = chokidar.watch(rootDir, {
      ignored: /(^|[\/\\])\..|node_modules/, // ignore dotfiles and node_modules
      persistent: true
    })

    watcher.on('all', () => {
      wss.clients.forEach(client => {
        if (client.readyState === 1) { // OPEN
          client.send(JSON.stringify({ type: 'update' }))
        }
      })
    })

    server.middlewares.use(async (req: any, res: any, next: any) => {
      if (!req.url.startsWith('/api/fs')) return next()
      
      const sendJSON = (data: any) => {
        res.setHeader('Content-Type', 'application/json')
        res.end(JSON.stringify(data))
      }

      let bodyStr = ''
      req.on('data', (chunk: Buffer) => bodyStr += chunk.toString())
      await new Promise(resolve => req.on('end', resolve))
      
      let body: any = {}
      if (bodyStr) {
        try { body = JSON.parse(bodyStr) } catch (e) {}
      }

      if (req.method === 'GET' && req.url === '/api/fs') {
        const buildTree = (dirId: string, dirPath: string) => {
          const name = path.basename(dirPath) || 'root'
          const node: any = { id: dirId, name, type: 'folder', children: [] }
          
          try {
            const files = fs.readdirSync(dirPath)
            for (const file of files) {
              if (file.startsWith('.') || file === 'node_modules') continue
              const fullPath = path.join(dirPath, file)
              const fileStats = fs.statSync(fullPath)
              const childId = dirId === 'root' ? file : `${dirId}/${file}`
              
              if (fileStats.isDirectory()) {
                node.children.push(buildTree(childId, fullPath))
              } else {
                node.children.push({ id: childId, name: file, type: 'file' })
              }
            }
          } catch(e) {}
          return node
        }
        
        try {
          // Send root instead of children so we always have a root node object
          const tree = buildTree('root', rootDir)
          sendJSON([tree])
        } catch (err) {
          sendJSON([])
        }
        return
      }

      if (req.method === 'POST') {
        const { targetPath, type } = body
        const fullPath = path.join(rootDir, targetPath)
        try {
          if (type === 'folder') {
            fs.mkdirSync(fullPath, { recursive: true })
          } else {
            fs.writeFileSync(fullPath, '')
          }
          sendJSON({ success: true })
        } catch (e: any) {
          sendJSON({ error: e.message })
        }
        return
      }

      if (req.method === 'PUT') {
        const { oldPath, newPath } = body
        try {
          if (oldPath === newPath) return sendJSON({ success: true })
          fs.renameSync(path.join(rootDir, oldPath), path.join(rootDir, newPath))
          sendJSON({ success: true })
        } catch(e: any) {
          sendJSON({ error: e.message })
        }
        return
      }

      if (req.method === 'DELETE') {
        const { targetPath } = body
        try {
          fs.rmSync(path.join(rootDir, targetPath), { recursive: true, force: true })
          sendJSON({ success: true })
        } catch(e: any) {
          sendJSON({ error: e.message })
        }
        return
      }

      next()
    })
  }
})

export default defineConfig({
  plugins: [react(), fileSystemPlugin()],
})
