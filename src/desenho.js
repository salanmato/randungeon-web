// Desenha o mapa da Dungeon num <canvas>, com câmera centrada no herói.
import { INTENCAO } from './combate.js'
import { chave, PAREDE } from './mapa.js'
import { saidaAberta } from './motor.js'

const COR = {
  fundo: '#0e0b09',
  parede: '#4d3d2f',
  paredeMemoria: '#2a221b',
  chao: '#2b231c',
  chaoMemoria: '#18130f',
  ponto: '#4f4033',
  pontoMemoria: '#2d241d',
  heroi: '#f2c46d',
  monstro: '#e0614f',
  dormindo: '#9c6a5e',
  chefe: '#ff8a3d',
  bau: '#e0b25a',
  armadilha: '#e0614f',
  saidaAberta: '#7fd1b9',
  saidaFechada: '#7d6e5e',
}

const SELO = {
  [INTENCAO.ATAQUE]: { cor: '#e0614f', texto: '!' },
  [INTENCAO.DEFESA]: { cor: '#6fa8dc', texto: '◆' },
  [INTENCAO.GOLPE_PESADO]: { cor: '#ff8a3d', texto: '!!' },
}

export class DesenhoMapa {
  constructor(canvas) {
    this.canvas = canvas
    this.ctx = canvas.getContext('2d')
    this.estado = null
    new ResizeObserver(() => this.redimensionar()).observe(canvas.parentElement)
  }

  redimensionar() {
    const caixa = this.canvas.parentElement.getBoundingClientRect()
    const dpr = window.devicePixelRatio || 1
    this.largura = Math.floor(caixa.width)
    this.altura = Math.floor(caixa.height)
    this.canvas.width = this.largura * dpr
    this.canvas.height = this.altura * dpr
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    if (this.estado) this.desenhar(this.estado)
  }

  desenhar(estado) {
    this.estado = estado
    const { ctx, largura: W, altura: H } = this
    if (!W || !H) return
    const { mapa } = estado.dungeon

    // Tamanho da casa: cabem pelo menos ~17 x 11 casas na tela.
    const T = Math.max(16, Math.min(30, Math.floor(Math.min(W / 17, H / 11))))
    // Câmera: centraliza o herói, sem passar das bordas do mapa.
    const camera = (tela, total, pos) => {
      if (total * T <= tela) return (tela - total * T) / 2
      return Math.min(0, Math.max(tela - total * T, tela / 2 - (pos + 0.5) * T))
    }
    const ox = camera(W, mapa.largura, estado.pos.x)
    const oy = camera(H, mapa.altura, estado.pos.y)
    const px = (x) => ox + x * T
    const py = (y) => oy + y * T

    ctx.fillStyle = COR.fundo
    ctx.fillRect(0, 0, W, H)

    const x0 = Math.max(0, Math.floor(-ox / T))
    const y0 = Math.max(0, Math.floor(-oy / T))
    const x1 = Math.min(mapa.largura - 1, Math.ceil((W - ox) / T))
    const y1 = Math.min(mapa.altura - 1, Math.ceil((H - oy) / T))

    // 1. chão e paredes
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const k = chave(mapa, x, y)
        if (!estado.explorado[k]) continue
        const vis = estado.visiveis.has(k)
        if (mapa.tiles[k] === PAREDE) {
          ctx.fillStyle = vis ? COR.parede : COR.paredeMemoria
          ctx.fillRect(px(x), py(y), T, T)
        } else {
          ctx.fillStyle = vis ? COR.chao : COR.chaoMemoria
          ctx.fillRect(px(x), py(y), T, T)
          ctx.fillStyle = vis ? COR.ponto : COR.pontoMemoria
          ctx.fillRect(px(x) + T / 2 - 1, py(y) + T / 2 - 1, 2, 2)
        }
      }
    }

    const letra = (texto, x, y, cor, escala = 0.78, negrito = true) => {
      ctx.fillStyle = cor
      ctx.font = `${negrito ? 'bold ' : ''}${Math.round(T * escala)}px ui-monospace, Menlo, Consolas, monospace`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(texto, px(x) + T / 2, py(y) + T / 2 + 1)
    }
    const explorado = (o) => estado.explorado[chave(mapa, o.x, o.y)]

    // 2. objetos lembrados (aparecem mesmo fora da visão)
    const { saida, baus, armadilhas, monstros } = estado.dungeon
    if (explorado(saida)) letra('>', saida.x, saida.y, saidaAberta(estado) ? COR.saidaAberta : COR.saidaFechada)
    for (const b of baus) if (!b.aberto && explorado(b)) letra('$', b.x, b.y, COR.bau)
    for (const a of armadilhas) if (a.revelada && explorado(a)) letra('^', a.x, a.y, COR.armadilha)

    // 3. monstros (só os que estão à vista)
    for (const m of monstros) {
      if (!m.vivo || !estado.visiveis.has(chave(mapa, m.x, m.y))) continue
      const cor = m.chefe ? COR.chefe : m.acordado ? COR.monstro : COR.dormindo
      letra(m.letra, m.x, m.y, cor, m.chefe ? 0.95 : 0.8)
      if (!m.acordado) letra('z', m.x + 0.35, m.y - 0.35, COR.dormindo, 0.4)

      if (m.vida < m.vidaMaxima) {
        ctx.fillStyle = '#000'
        ctx.fillRect(px(m.x) + 2, py(m.y) + T - 4, T - 4, 3)
        ctx.fillStyle = cor
        ctx.fillRect(px(m.x) + 2, py(m.y) + T - 4, (T - 4) * (m.vida / m.vidaMaxima), 3)
      }

      const selo = SELO[m.intencao]
      if (selo) {
        const r = T * 0.26
        const cx = px(m.x) + T - r * 0.6
        const cy = py(m.y) + r * 0.6
        ctx.beginPath()
        ctx.arc(cx, cy, r, 0, Math.PI * 2)
        ctx.fillStyle = selo.cor
        ctx.fill()
        ctx.fillStyle = '#120d0a'
        ctx.font = `bold ${Math.round(r * 1.3)}px ui-monospace, Menlo, monospace`
        ctx.fillText(selo.texto, cx, cy + 1)
      }
    }

    // 4. herói
    letra('@', estado.pos.x, estado.pos.y, COR.heroi, 0.85)
  }
}
