// Geração aleatória de Dungeons: bioma, áreas com monstros e baús, e o chefe.
import { BIOMAS, CHEFES, DUNGEON, MONSTROS } from './dados.js'
import { Monstro } from './entidades.js'

function criarMonstro(tipo, bioma, nivel, chefe, aleatorio) {
  const { vida, ataque } = chefe ? DUNGEON.chefe(nivel) : DUNGEON.monstro(nivel)
  return new Monstro({
    nome: `${tipo.nome} ${bioma.de}`,
    genero: tipo.genero,
    nivel,
    vida,
    ataque,
    chefe,
  })
}

function criarArea(bioma, nivel, aleatorio) {
  const [min, max] = DUNGEON.monstrosPorArea
  const quantidade = aleatorio.inteiro(min, max)
  const monstros = Array.from({ length: quantidade }, () =>
    criarMonstro(aleatorio.escolher(MONSTROS), bioma, nivel, false, aleatorio),
  )

  const bau = DUNGEON.bau(nivel)
  return {
    monstros,
    bau: {
      moedas: aleatorio.inteiro(...bau.moedas),
      pocoes: aleatorio.inteiro(...bau.pocoes),
    },
  }
}

export function gerarDungeon(nivel, aleatorio) {
  const bioma = aleatorio.escolher(BIOMAS)
  const areas = Array.from({ length: DUNGEON.areas }, () => criarArea(bioma, nivel, aleatorio))
  const chefe = criarMonstro(aleatorio.escolher(CHEFES), bioma, nivel, true, aleatorio)

  return {
    nome: nivel === 0 ? `Simulador ${bioma.de}` : `Dungeon ${bioma.de} — nível ${nivel}`,
    nivel,
    bioma: bioma.nome,
    areas,
    chefe,
  }
}

export function recompensaDoChefe(nivel, aleatorio) {
  return aleatorio.inteiro(...DUNGEON.recompensa(nivel))
}
