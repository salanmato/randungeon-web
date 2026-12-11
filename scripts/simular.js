// Simulador de balanceamento: um "bot" joga milhares de semanas
// e mostra a taxa de vitória. Use depois de mexer em src/dados.js:
//   node scripts/simular.js [partidas]
import { criarAleatorio } from '../src/aleatorio.js'
import { ACAO, INTENCAO, decidirIntencao, resolverTurno } from '../src/combate.js'
import { ARMAS_INICIAIS, ARMAS_LOJA, COLETE_INICIAL, COLETES_LOJA, HEROI, SEMANA } from '../src/dados.js'
import { gerarDungeon, recompensaDoChefe } from '../src/dungeon.js'
import { Heroi } from '../src/entidades.js'
import { comprarArma, comprarColete, comprarPocoes, tratarNaEnfermaria, treinar } from '../src/servicos.js'

const PARTIDAS = Number(process.argv[2]) || 3000

function escolherAcao(h, m, intencao) {
  const pocaoUtil = h.pocoes > 0 && !h.vidaCheia
  if (intencao === INTENCAO.DEFESA) return pocaoUtil && h.vida < h.vidaMaxima * 0.6 ? ACAO.POCAO : ACAO.ATACAR
  if (m.vida <= h.ataque * 0.9) return ACAO.ATACAR
  if (intencao === INTENCAO.GOLPE_PESADO) return ACAO.DEFENDER
  if (h.vida < h.vidaMaxima * 0.35) return pocaoUtil ? ACAO.POCAO : ACAO.DEFENDER
  return h.vida < m.ataque * 2.5 ? ACAO.DEFENDER : ACAO.ATACAR
}

function lutar(h, m, a) {
  while (h.vivo && m.vivo) {
    const intencao = decidirIntencao(m, a)
    resolverTurno(h, m, escolherAcao(h, m, intencao), intencao, a)
  }
  return h.vivo
}

function explorar(h, d, a) {
  for (const area of d.areas) {
    for (const m of area.monstros) if (!lutar(h, m, a)) return false
    h.ganharMoedas(area.bau.moedas)
    h.ganharPocoes(area.bau.pocoes)
    while (h.vida < h.vidaMaxima * 0.5 && h.usarPocao().ok);
  }
  if (!lutar(h, d.chefe, a)) return false
  h.ganharMoedas(recompensaDoChefe(d.nivel, a))
  return true
}

function compras(h) {
  if (h.vida < h.vidaMaxima * 0.8) tratarNaEnfermaria(h)
  const melhorColete = COLETES_LOJA.filter((c) => c.vida > h.colete.vida && c.preco <= h.moedas).at(-1)
  if (melhorColete) comprarColete(h, melhorColete)
  const melhorArma = ARMAS_LOJA.filter((x) => x.tipo === h.arma.tipo && x.ataque > h.arma.ataque && x.preco <= h.moedas).at(-1)
  if (melhorArma) comprarArma(h, melhorArma)
  while (h.pocoes < 3 && comprarPocoes(h, 1).ok);
  while (h.moedas > 60 && treinar(h, h.moedas % 2 ? 'ataque' : 'vida').ok);
}

function partida(armaInicial, a) {
  const h = new Heroi('Bot', armaInicial, COLETE_INICIAL)
  h.ganharPocoes(HEROI.pocoesIniciais)
  if (!explorar(h, gerarDungeon(0, a), a)) return 0
  for (let dia = 0; dia < SEMANA.length; dia++) {
    compras(h)
    if (!explorar(h, gerarDungeon(dia + 1, a), a)) return dia + 1
  }
  return SEMANA.length + 1
}

const a = criarAleatorio(2026)
console.log(`${PARTIDAS} partidas por arma (bot com estratégia razoável)\n`)
for (const arma of ARMAS_INICIAIS) {
  const resultados = Array.from({ length: PARTIDAS }, () => partida(arma, a))
  const pct = (n) => `${((n / PARTIDAS) * 100).toFixed(1)}%`.padStart(6)
  const morreuEm = ['Simulador', ...SEMANA].map((nome, i) => `${nome.split('-')[0]} ${pct(resultados.filter((r) => r === i).length)}`)
  console.log(`${arma.nome.padEnd(16)} vitória ${pct(resultados.filter((r) => r > SEMANA.length).length)}`)
  console.log(`  derrotas: ${morreuEm.join(' · ')}\n`)
}
