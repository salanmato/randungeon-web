// Geração aleatória de Dungeons: mapa, monstros, baús, armadilhas, chefe e saída.
import { BIOMAS, CHEFES, DUNGEON, MONSTROS } from './dados.js'
import { Monstro } from './entidades.js'
import { chave, ehChao, gerarMapa, mapaDeDistancias } from './mapa.js'

function criarMonstro(tipo, bioma, nivel, chefe, pos) {
  const { vida, ataque } = chefe ? DUNGEON.chefe(nivel) : DUNGEON.monstro(nivel)
  return new Monstro({ nome: `${tipo.nome} ${bioma.de}`, genero: tipo.genero, nivel, vida, ataque, chefe, ...pos })
}

export function gerarDungeon(nivel, aleatorio) {
  const bioma = aleatorio.escolher(BIOMAS)
  let mapa
  do mapa = gerarMapa(DUNGEON.mapa(nivel), aleatorio)
  while (mapa.salas.length < 3)
  const [salaInicial, ...outrasSalas] = mapa.salas
  const inicio = salaInicial.centro

  // A saída fica na sala mais distante (em passos) do início.
  const dist = mapaDeDistancias(mapa, inicio)
  const salaFinal = outrasSalas.reduce((a, b) => (dist[chave(mapa, b.centro.x, b.centro.y)] > dist[chave(mapa, a.centro.x, a.centro.y)] ? b : a))
  const saida = salaFinal.centro

  // Casas ocupadas, para não colocar duas coisas no mesmo lugar.
  const ocupadas = new Set([chave(mapa, inicio.x, inicio.y), chave(mapa, saida.x, saida.y)])
  const casaLivre = (salas) => {
    for (let t = 0; t < 200; t++) {
      const s = aleatorio.escolher(salas)
      const x = aleatorio.inteiro(s.x, s.x + s.l - 1)
      const y = aleatorio.inteiro(s.y, s.y + s.a - 1)
      if (!ocupadas.has(chave(mapa, x, y))) {
        ocupadas.add(chave(mapa, x, y))
        return { x, y }
      }
    }
    return null
  }

  // O chefe guarda a saída, numa casa vizinha a ela.
  const vizinhoDaSaida = [[-1, 0], [1, 0], [0, -1], [0, 1]]
    .map(([dx, dy]) => ({ x: saida.x + dx, y: saida.y + dy }))
    .find((p) => ehChao(mapa, p.x, p.y))
  ocupadas.add(chave(mapa, vizinhoDaSaida.x, vizinhoDaSaida.y))
  const chefe = criarMonstro(aleatorio.escolher(CHEFES), bioma, nivel, true, vizinhoDaSaida)

  const monstros = [chefe]
  for (let i = 0; i < DUNGEON.monstros(nivel); i++) {
    const pos = casaLivre(outrasSalas)
    if (pos) monstros.push(criarMonstro(aleatorio.escolher(MONSTROS), bioma, nivel, false, pos))
  }

  const bau = DUNGEON.bau(nivel)
  const baus = []
  for (let i = 0; i < DUNGEON.baus(nivel); i++) {
    const pos = casaLivre(outrasSalas)
    if (pos) baus.push({ ...pos, moedas: aleatorio.inteiro(...bau.moedas), pocoes: aleatorio.inteiro(...bau.pocoes), aberto: false })
  }

  // Armadilhas podem estar em qualquer sala, menos na inicial.
  const armadilhas = []
  for (let i = 0; i < DUNGEON.armadilhas(nivel); i++) {
    const pos = casaLivre(outrasSalas)
    if (pos) armadilhas.push({ ...pos, revelada: false })
  }

  return {
    nome: nivel === 0 ? `Simulador ${bioma.de}` : `Dungeon ${bioma.de} — nível ${nivel}`,
    nivel,
    bioma: bioma.nome,
    mapa,
    inicio,
    saida,
    chefe,
    monstros,
    baus,
    armadilhas,
  }
}

export function recompensaDoChefe(nivel, aleatorio) {
  return aleatorio.inteiro(...DUNGEON.recompensa(nivel))
}
