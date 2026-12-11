// Mapa em grade: geração de salas e corredores, vizinhança e caminhos (BFS).
// As posições são { x, y }; `chave(mapa, x, y)` vira um número único por casa.

export const PAREDE = 0
export const CHAO = 1

// Só 4 direções: cima, baixo, esquerda, direita.
export const DIRECOES = [
  { dx: 0, dy: -1 },
  { dx: 0, dy: 1 },
  { dx: -1, dy: 0 },
  { dx: 1, dy: 0 },
]

export const chave = (mapa, x, y) => y * mapa.largura + x
export const dentro = (mapa, x, y) => x >= 0 && y >= 0 && x < mapa.largura && y < mapa.altura
export const ehChao = (mapa, x, y) => dentro(mapa, x, y) && mapa.tiles[chave(mapa, x, y)] === CHAO
export const distancia = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y)
export const adjacente = (a, b) => distancia(a, b) === 1

const centro = (s) => ({ x: s.x + Math.floor(s.l / 2), y: s.y + Math.floor(s.a / 2) })

function cavar(mapa, x, y) {
  mapa.tiles[chave(mapa, x, y)] = CHAO
}

function sobrepoe(a, b) {
  // margem de 1 casa para as salas não se encostarem
  return a.x - 1 <= b.x + b.l && b.x - 1 <= a.x + a.l && a.y - 1 <= b.y + b.a && b.y - 1 <= a.y + a.a
}

// Corredor em "L" entre dois pontos.
function corredor(mapa, de, para, aleatorio) {
  const horizontalPrimeiro = aleatorio.chance(0.5)
  const canto = horizontalPrimeiro ? { x: para.x, y: de.y } : { x: de.x, y: para.y }
  for (const [a, b] of [[de, canto], [canto, para]]) {
    for (let x = Math.min(a.x, b.x); x <= Math.max(a.x, b.x); x++) cavar(mapa, x, a.y)
    for (let y = Math.min(a.y, b.y); y <= Math.max(a.y, b.y); y++) cavar(mapa, b.x, y)
  }
}

export function gerarMapa({ largura, altura, salas: alvo }, aleatorio) {
  const mapa = { largura, altura, tiles: new Uint8Array(largura * altura), salas: [] }

  for (let tentativa = 0; tentativa < 300 && mapa.salas.length < alvo; tentativa++) {
    const l = aleatorio.inteiro(4, 8)
    const a = aleatorio.inteiro(3, 6)
    const sala = { x: aleatorio.inteiro(1, largura - l - 1), y: aleatorio.inteiro(1, altura - a - 1), l, a }
    if (mapa.salas.some((s) => sobrepoe(s, sala))) continue
    for (let y = sala.y; y < sala.y + a; y++) for (let x = sala.x; x < sala.x + l; x++) cavar(mapa, x, y)
    mapa.salas.push(sala)
  }

  // Liga as salas da esquerda para a direita, e mais uma ligação extra para criar um atalho.
  mapa.salas.sort((s1, s2) => s1.x - s2.x)
  mapa.salas.forEach((s) => (s.centro = centro(s)))
  for (let i = 1; i < mapa.salas.length; i++) corredor(mapa, mapa.salas[i - 1].centro, mapa.salas[i].centro, aleatorio)
  if (mapa.salas.length > 3) {
    const a = aleatorio.inteiro(0, mapa.salas.length - 3)
    corredor(mapa, mapa.salas[a].centro, mapa.salas[a + 2].centro, aleatorio)
  }
  return mapa
}

// Busca em largura a partir de `origem`.
// Devolve o caminho (sem a origem) até a primeira casa que satisfaz `objetivo`, ou null.
// `passavel(x, y)` diz por onde se pode andar (o objetivo pode estar numa casa não passável).
export function buscarCaminho(mapa, origem, objetivo, passavel) {
  const inicio = chave(mapa, origem.x, origem.y)
  const veioDe = new Map([[inicio, -1]])
  const fila = [origem]

  for (let i = 0; i < fila.length; i++) {
    const atual = fila[i]
    for (const { dx, dy } of DIRECOES) {
      const x = atual.x + dx
      const y = atual.y + dy
      if (!dentro(mapa, x, y)) continue
      const k = chave(mapa, x, y)
      if (veioDe.has(k)) continue
      veioDe.set(k, chave(mapa, atual.x, atual.y))
      if (objetivo(x, y)) {
        const caminho = []
        for (let c = k; c !== inicio; c = veioDe.get(c)) caminho.unshift({ x: c % mapa.largura, y: Math.floor(c / mapa.largura) })
        return caminho
      }
      if (passavel(x, y)) fila.push({ x, y })
    }
  }
  return null
}

// Distância (em passos) de `origem` até todas as casas de chão.
export function mapaDeDistancias(mapa, origem) {
  const dist = new Int32Array(mapa.largura * mapa.altura).fill(-1)
  dist[chave(mapa, origem.x, origem.y)] = 0
  const fila = [origem]
  for (let i = 0; i < fila.length; i++) {
    const { x, y } = fila[i]
    for (const { dx, dy } of DIRECOES) {
      const nx = x + dx
      const ny = y + dy
      if (!ehChao(mapa, nx, ny) || dist[chave(mapa, nx, ny)] !== -1) continue
      dist[chave(mapa, nx, ny)] = dist[chave(mapa, x, y)] + 1
      fila.push({ x: nx, y: ny })
    }
  }
  return dist
}
