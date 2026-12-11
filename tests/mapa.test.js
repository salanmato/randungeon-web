import { test } from 'node:test'
import assert from 'node:assert/strict'

import { criarAleatorio } from '../src/aleatorio.js'
import { INTENCAO } from '../src/combate.js'
import { ARMAS_INICIAIS, COLETE_INICIAL, DUNGEON } from '../src/dados.js'
import { gerarDungeon } from '../src/dungeon.js'
import { Heroi, Monstro } from '../src/entidades.js'
import { CHAO, chave, ehChao, mapaDeDistancias, PAREDE } from '../src/mapa.js'
import { COMANDO, criarExploracao, executar } from '../src/motor.js'
import { calcularVisao } from '../src/visao.js'

// Sem variação, sem crítico; monstros sempre escolhem atacar.
const semSorte = { proximo: () => 0.9, variacao: () => 1, chance: () => false, inteiro: (a) => a, escolher: (l) => l[0] }

const novoHeroi = () => new Heroi('Teste', ARMAS_INICIAIS[2], COLETE_INICIAL) // Espada Longa: ataque 26, vida 150

// Monta uma Dungeon a partir de um desenho:
// # parede · . chão · @ início · > saída · g monstro · B chefe · $ baú · ^ armadilha
function dungeonDeTexto(linhas, { vidaMonstro = 100, ataqueMonstro = 20 } = {}) {
  const altura = linhas.length
  const largura = linhas[0].length
  const mapa = { largura, altura, tiles: new Uint8Array(largura * altura), salas: [] }
  const d = { nome: 'Teste', nivel: 1, mapa, monstros: [], baus: [], armadilhas: [], saida: { x: -1, y: -1 } }
  linhas.forEach((linha, y) =>
    [...linha].forEach((c, x) => {
      mapa.tiles[chave(mapa, x, y)] = c === '#' ? PAREDE : CHAO
      const pos = { x, y }
      if (c === '@') d.inicio = pos
      if (c === '>') d.saida = pos
      if (c === '$') d.baus.push({ ...pos, moedas: 7, pocoes: 1, aberto: false })
      if (c === '^') d.armadilhas.push({ ...pos, revelada: false })
      if (c === 'g' || c === 'B') {
        const m = new Monstro({ nome: c === 'B' ? 'Troll' : 'Goblin', nivel: 1, vida: vidaMonstro, ataque: ataqueMonstro, chefe: c === 'B', ...pos })
        d.monstros.push(m)
        if (c === 'B') d.chefe = m
      }
    }),
  )
  d.chefe ??= new Monstro({ nome: 'Troll', nivel: 1, vida: 0, ataque: 0, chefe: true, x: -5, y: -5 })
  return d
}

const andar = (estado, dx, dy) => executar(estado, { tipo: COMANDO.MOVER, dx, dy }, semSorte)
const defender = (estado) => executar(estado, { tipo: COMANDO.DEFENDER }, semSorte)

test('mapas gerados: tudo conectado e nada em cima de parede ou de outra coisa', () => {
  for (let nivel = 0; nivel <= 5; nivel++) {
    for (let semente = 1; semente <= 40; semente++) {
      const d = gerarDungeon(nivel, criarAleatorio(semente * 100 + nivel))
      const { mapa } = d
      const dist = mapaDeDistancias(mapa, d.inicio)
      for (let k = 0; k < mapa.tiles.length; k++) {
        if (mapa.tiles[k] === CHAO) assert.notEqual(dist[k], -1, `casa isolada (nível ${nivel}, semente ${semente})`)
      }
      const coisas = [d.inicio, d.saida, ...d.monstros, ...d.baus, ...d.armadilhas]
      const chaves = coisas.map((c) => chave(mapa, c.x, c.y))
      assert.equal(new Set(chaves).size, chaves.length, 'duas coisas na mesma casa')
      for (const c of coisas) assert.ok(ehChao(mapa, c.x, c.y))
      assert.ok(mapa.salas.length >= 3)
    }
  }
})

test('a visão não atravessa paredes', () => {
  const d = dungeonDeTexto([
    '#########',
    '#@..#...#',
    '#########',
  ])
  const vis = calcularVisao(d.mapa, d.inicio, DUNGEON.raioVisao)
  assert.ok(vis.has(chave(d.mapa, 3, 1)))
  assert.ok(vis.has(chave(d.mapa, 4, 1))) // a própria parede é vista
  assert.ok(!vis.has(chave(d.mapa, 5, 1)))
})

test('andar contra a parede não gasta o turno', () => {
  const estado = criarExploracao(novoHeroi(), dungeonDeTexto(['###', '#@#', '###']))
  assert.equal(andar(estado, 1, 0).consumiu, false)
  assert.equal(estado.turno, 0)
})

test('andar contra um monstro ataca ele', () => {
  const estado = criarExploracao(novoHeroi(), dungeonDeTexto(['#####', '#@g.#', '#####']))
  const [g] = estado.dungeon.monstros
  andar(estado, 1, 0)
  assert.equal(g.vida, 100 - 26)
  assert.deepEqual(estado.pos, { x: 1, y: 1 })
})

test('monstro que chega ao lado anuncia a intenção e só ataca no turno seguinte', () => {
  const heroi = novoHeroi()
  const estado = criarExploracao(heroi, dungeonDeTexto(['#######', '#@...g#', '#######']))
  const [g] = estado.dungeon.monstros
  assert.equal(g.acordado, true) // viu o herói ao entrar

  defender(estado) // g anda para x=4
  defender(estado) // g anda para x=3
  defender(estado) // g chega em x=2 (ao lado) e anuncia
  assert.equal(g.x, 2)
  assert.equal(g.intencao, INTENCAO.ATAQUE)
  assert.equal(heroi.vida, 150)

  andar(estado, 1, 0) // o herói ataca; g cumpre o ataque
  assert.equal(g.vida, 100 - 26)
  assert.equal(heroi.vida, 150 - 20)
})

test('defender bloqueia 75% e contra-ataca', () => {
  const heroi = novoHeroi()
  const estado = criarExploracao(heroi, dungeonDeTexto(['#####', '#@g.#', '#####']))
  const [g] = estado.dungeon.monstros
  defender(estado) // g anuncia
  defender(estado) // g ataca, herói bloqueia
  assert.equal(heroi.vida, 150 - 5)
  assert.equal(g.vida, 100 - 13)
})

test('monstro dormindo atrás da parede não acorda; ao ver o herói, acorda e persegue', () => {
  const d = dungeonDeTexto([
    '#########',
    '#@......#',
    '#######.#',
    '#g......#',
    '#########',
  ])
  const estado = criarExploracao(novoHeroi(), d)
  const [g] = d.monstros
  assert.equal(g.acordado, false)
  for (let i = 0; i < 6; i++) andar(estado, 1, 0) // herói vai até x=7, y=1
  andar(estado, 0, 1) // entra no corredor: a parede ainda esconde o monstro
  assert.equal(g.acordado, false)
  andar(estado, 0, 1) // chega no corredor de baixo: agora se veem
  assert.equal(g.acordado, true)
  const antes = g.x
  defender(estado)
  assert.equal(g.x, antes + 1)
})

test('baú dá moedas e poções uma vez só', () => {
  const heroi = novoHeroi()
  const estado = criarExploracao(heroi, dungeonDeTexto(['#####', '#@$.#', '#####']))
  andar(estado, 1, 0)
  andar(estado, 1, 0)
  andar(estado, -1, 0)
  assert.equal(heroi.moedas, 7)
  assert.equal(heroi.pocoes, 1)
})

test('armadilha machuca e fica revelada', () => {
  const heroi = novoHeroi()
  const estado = criarExploracao(heroi, dungeonDeTexto(['#####', '#@^.#', '#####']))
  andar(estado, 1, 0)
  assert.equal(heroi.vida, 150 - DUNGEON.danoArmadilha(1))
  assert.equal(estado.dungeon.armadilhas[0].revelada, true)
})

test('a saída só abre depois que o chefe cai', () => {
  const heroi = novoHeroi()
  const estado = criarExploracao(heroi, dungeonDeTexto(['######', '#@>B.#', '######'], { vidaMonstro: 20, ataqueMonstro: 1 }))
  andar(estado, 1, 0) // pisa na saída: selada
  assert.equal(estado.saiu, false)
  andar(estado, 1, 0) // ataca o chefe (20 de vida, 26 de dano)
  assert.equal(estado.dungeon.chefe.vivo, false)
  andar(estado, -1, 0) // sai da saída...
  andar(estado, 1, 0) // ...e volta: agora sai
  assert.equal(estado.saiu, true)
})
