// Servidor estático mínimo, sem dependências, para jogar localmente:
//   npm start  →  http://localhost:8080
// (Módulos ES não carregam abrindo o index.html direto do disco.)
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join, normalize, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const RAIZ = fileURLToPath(new URL('.', import.meta.url))
const PORTA = Number(process.env.PORT) || 8080
const TIPOS = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
}

createServer(async (req, res) => {
  const caminho = decodeURIComponent(new URL(req.url, 'http://x').pathname)
  const arquivo = normalize(join(RAIZ, caminho.endsWith('/') ? caminho + 'index.html' : caminho))
  if (!arquivo.startsWith(RAIZ) || arquivo.split(sep).includes('node_modules')) {
    res.writeHead(403).end()
    return
  }
  try {
    const conteudo = await readFile(arquivo)
    res.writeHead(200, { 'Content-Type': TIPOS[extname(arquivo)] ?? 'application/octet-stream' })
    res.end(conteudo)
  } catch {
    res.writeHead(404).end('Não encontrado')
  }
}).listen(PORTA, () => console.log(`ranDungeon rodando em http://localhost:${PORTA}`))
