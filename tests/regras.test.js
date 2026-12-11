import { test } from 'node:test'
import assert from 'node:assert/strict'

import { criarAleatorio } from '../src/aleatorio.js'
import { ACAO, INTENCAO, resolverTurno } from '../src/combate.js'
import { ARMAS_INICIAIS, COMBATE, ARMAS_LOJA, COLETE_INICIAL, COLETES_LOJA, DUNGEON, PRECOS } from '../src/dados.js'
import { gerarDungeon } from '../src/dungeon.js'
import { Heroi, Monstro } from '../src/entidades.js'
import { comprarArma, comprarColete, comprarPocoes, tratarNaEnfermaria, treinar } from '../src/servicos.js'

const [ADAGA, ESCUDO, LONGA] = ARMAS_INICIAIS
const novoHeroi = (arma = LONGA) => new Heroi('Teste', arma, COLETE_INICIAL)
const novoMonstro = (extra = {}) => new Monstro({ nome: 'Goblin', genero: 'm', nivel: 1, vida: 100, ataque: 20, ...extra })

// Aleatório "fixo": sem variação de dano e sem críticos / golpes duplos.
const semSorte = { proximo: () => 0.5, variacao: () => 1, chance: () => false, inteiro: (a) => a, escolher: (l) => l[0] }

test('herói começa com vida = base + colete e ataque = base + arma', () => {
  const h = novoHeroi(LONGA)
  assert.equal(h.vidaMaxima, 150)
  assert.equal(h.vida, 150)
  assert.equal(h.ataque, 26)
})

test('dano nunca deixa a vida negativa', () => {
  const h = novoHeroi()
  h.receberDano(9999)
  assert.equal(h.vida, 0)
  assert.equal(h.vivo, false)
})

test('poção cura até o máximo e não é gasta com vida cheia', () => {
  const h = novoHeroi()
  h.ganharPocoes(2)
  assert.equal(h.usarPocao().ok, false)
  assert.equal(h.pocoes, 2)
  h.receberDano(20)
  assert.deepEqual(h.usarPocao(), { ok: true, curado: 20 })
  assert.equal(h.pocoes, 1)
})

test('atacar um monstro que ataca: os dois sofrem dano cheio', () => {
  const h = novoHeroi(LONGA)
  const m = novoMonstro()
  resolverTurno(h, m, ACAO.ATACAR, INTENCAO.ATAQUE, semSorte)
  assert.equal(m.vida, 100 - 26)
  assert.equal(h.vida, 150 - 20)
})

test('monstro defendendo sofre só 25% e não ataca', () => {
  const h = novoHeroi(LONGA)
  const m = novoMonstro()
  resolverTurno(h, m, ACAO.ATACAR, INTENCAO.DEFESA, semSorte)
  assert.equal(m.vida, 100 - Math.round(26 * 0.25))
  assert.equal(h.vida, 150)
})

test('defender reduz o dano a 25% e contra-ataca com 50%', () => {
  const h = novoHeroi(LONGA)
  const m = novoMonstro()
  resolverTurno(h, m, ACAO.DEFENDER, INTENCAO.ATAQUE, semSorte)
  assert.equal(h.vida, 150 - 5)
  assert.equal(m.vida, 100 - 13)
})

test('golpe pesado do chefe causa dano dobrado', () => {
  const h = novoHeroi(LONGA)
  const m = novoMonstro({ chefe: true })
  resolverTurno(h, m, ACAO.DEFENDER, INTENCAO.GOLPE_PESADO, semSorte)
  assert.equal(h.vida, 150 - 10)
})

test('Espada e Escudo reduz o dano recebido', () => {
  const h = novoHeroi(ESCUDO)
  resolverTurno(h, novoMonstro(), ACAO.ATACAR, INTENCAO.ATAQUE, semSorte)
  assert.equal(h.vida, 150 - Math.round(20 * COMBATE.reducaoEscudo))
})

test('Adaga pode dar golpe duplo e Espada Longa pode dar crítico', () => {
  const sorte = { ...semSorte, chance: () => true }
  const adaga = novoHeroi(ADAGA)
  const m1 = novoMonstro()
  resolverTurno(adaga, m1, ACAO.ATACAR, INTENCAO.DEFESA, sorte)
  assert.equal(m1.vida, 100 - 2 * Math.round(adaga.ataque * 0.25))

  const longa = novoHeroi(LONGA)
  const m2 = novoMonstro()
  resolverTurno(longa, m2, ACAO.ATACAR, INTENCAO.DEFESA, sorte)
  assert.equal(m2.vida, 100 - Math.round(26 * 1.75 * 0.25))
})

test('monstro morto não ataca de volta', () => {
  const h = novoHeroi(LONGA)
  const m = novoMonstro({ vida: 5 })
  resolverTurno(h, m, ACAO.ATACAR, INTENCAO.ATAQUE, semSorte)
  assert.equal(m.vivo, false)
  assert.equal(h.vida, 150)
})

test('poção com vida cheia não gasta o turno', () => {
  const h = novoHeroi()
  h.ganharPocoes(1)
  const { turnoConsumido } = resolverTurno(h, novoMonstro(), ACAO.POCAO, INTENCAO.ATAQUE, semSorte)
  assert.equal(turnoConsumido, false)
  assert.equal(h.vida, h.vidaMaxima)
})

test('poções custam o preço certo (bug do original cobrava 1 moeda cada)', () => {
  const h = novoHeroi()
  h.ganharMoedas(100)
  assert.equal(comprarPocoes(h, 3).ok, true)
  assert.equal(h.moedas, 100 - 3 * PRECOS.pocao)
  assert.equal(h.pocoes, 3)
  assert.equal(comprarPocoes(h, 10).ok, false)
})

test('comprar arma: paga, equipa e guarda a antiga; não deixa comprar repetida', () => {
  const h = novoHeroi(ADAGA)
  h.ganharMoedas(200)
  const arma = ARMAS_LOJA[0]
  assert.equal(comprarArma(h, arma).ok, true)
  assert.equal(h.arma.nome, arma.nome)
  assert.equal(h.arma.preco, undefined)
  assert.equal(h.mochila.armas[0].nome, 'Adaga')
  assert.equal(h.moedas, 200 - arma.preco)
  assert.equal(comprarArma(h, arma).ok, false)
})

test('itens da loja não são compartilhados entre heróis', () => {
  const h = novoHeroi()
  h.ganharMoedas(999)
  comprarArma(h, ARMAS_LOJA[0])
  h.arma.ataque = 1
  assert.notEqual(ARMAS_LOJA[0].ataque, 1)
})

test('trocar para um colete menor limita a vida atual', () => {
  const h = novoHeroi()
  h.ganharMoedas(999)
  comprarColete(h, COLETES_LOJA[3])
  h.curar(9999)
  h.trocarColete(0)
  assert.equal(h.colete.nome, COLETE_INICIAL.nome)
  assert.equal(h.vida, h.vidaMaxima)
})

test('enfermaria cura tudo e cobra; avisa sem moedas', () => {
  const h = novoHeroi()
  h.receberDano(50)
  assert.equal(tratarNaEnfermaria(h).ok, false)
  h.ganharMoedas(PRECOS.enfermaria)
  assert.equal(tratarNaEnfermaria(h).ok, true)
  assert.equal(h.vida, h.vidaMaxima)
  assert.equal(h.moedas, 0)
})

test('treino aumenta ataque ou vida máxima', () => {
  const h = novoHeroi()
  h.ganharMoedas(PRECOS.treino * 2)
  const ataque = h.ataque
  const vida = h.vidaMaxima
  treinar(h, 'ataque')
  treinar(h, 'vida')
  assert.equal(h.ataque, ataque + 5)
  assert.equal(h.vidaMaxima, vida + 20)
  assert.equal(treinar(h, 'ataque').ok, false)
})

test('dungeon gerada tem 3 áreas, chefe e números da tabela', () => {
  const d = gerarDungeon(2, criarAleatorio(42))
  assert.equal(d.areas.length, DUNGEON.areas)
  assert.equal(d.chefe.chefe, true)
  assert.equal(d.chefe.vidaMaxima, DUNGEON.chefe(2).vida)
  for (const area of d.areas) {
    assert.ok(area.monstros.length <= DUNGEON.monstrosPorArea[1])
    for (const m of area.monstros) assert.equal(m.ataque, DUNGEON.monstro(2).ataque)
  }
})

test('mesma semente gera a mesma dungeon', () => {
  const a = gerarDungeon(3, criarAleatorio(7))
  const b = gerarDungeon(3, criarAleatorio(7))
  assert.equal(a.nome, b.nome)
  assert.deepEqual(a.areas.map((x) => x.monstros.length), b.areas.map((x) => x.monstros.length))
})

test('salvar e carregar o herói mantém tudo', () => {
  const h = novoHeroi()
  h.ganharMoedas(42)
  h.receberDano(10)
  h.dungeonsLimpas.push('X')
  const copia = Heroi.fromJSON(JSON.parse(JSON.stringify(h)))
  assert.equal(copia.moedas, 42)
  assert.equal(copia.vida, h.vida)
  assert.equal(copia.ataque, h.ataque)
  assert.deepEqual(copia.dungeonsLimpas, ['X'])
})
