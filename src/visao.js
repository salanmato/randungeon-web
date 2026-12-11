// Campo de visão: uma casa é visível se a linha reta até ela não passa por parede.
import { chave, dentro, ehChao } from './mapa.js'

// Linha de Bresenham; true se nenhuma casa no meio do caminho é parede.
function linhaLivre(mapa, x0, y0, x1, y1) {
  const dx = Math.abs(x1 - x0)
  const dy = -Math.abs(y1 - y0)
  const sx = x0 < x1 ? 1 : -1
  const sy = y0 < y1 ? 1 : -1
  let erro = dx + dy
  let x = x0
  let y = y0
  while (true) {
    if (x === x1 && y === y1) return true
    if (!(x === x0 && y === y0) && !ehChao(mapa, x, y)) return false
    const e2 = 2 * erro
    if (e2 >= dy) {
      erro += dy
      x += sx
    }
    if (e2 <= dx) {
      erro += dx
      y += sy
    }
  }
}

// Devolve um Set com as chaves das casas visíveis a partir de `origem`.
export function calcularVisao(mapa, origem, raio) {
  const visiveis = new Set()
  for (let y = origem.y - raio; y <= origem.y + raio; y++) {
    for (let x = origem.x - raio; x <= origem.x + raio; x++) {
      if (!dentro(mapa, x, y)) continue
      const dx = x - origem.x
      const dy = y - origem.y
      if (dx * dx + dy * dy > raio * raio + raio) continue
      if (linhaLivre(mapa, origem.x, origem.y, x, y)) visiveis.add(chave(mapa, x, y))
    }
  }
  return visiveis
}
