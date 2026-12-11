// Simulador de balanceamento: um "bot" joga milhares de semanas
// e mostra a taxa de vitória. Use depois de mexer em src/dados.js:
//   node scripts/simular.js [partidas]
import { criarAleatorio } from '../src/aleatorio.js'
import { INTENCAO } from '../src/combate.js'
import { ARMAS_INICIAIS, ARMAS_LOJA, COLETE_INICIAL, COLETES_LOJA, HEROI, SEMANA } from '../src/dados.js'
import { gerarDungeon, recompensaDoChefe } from '../src/dungeon.js'
import { Heroi } from '../src/entidades.js'
import { adjacente, buscarCaminho, chave, DIRECOES, ehChao } from '../src/mapa.js'
import { COMANDO, criarExploracao, executar, saidaAberta, visivel } from '../src/motor.js'
import { comprarArma, comprarColete, comprarPocoes, tratarNaEnfermaria, treinar } from '../src/servicos.js'

const PARTIDAS = Number(process.argv[2]) || 1000
const LIMITE_TURNOS = 2000

function decidir(estado) {
  const { heroi: h, dungeon, pos } = estado
  const { mapa } = dungeon
  const vivos = dungeon.monstros.filter((m) => m.vivo)
  const vizinhos = vivos.filter((m) => adjacente(m, pos))
  const pocaoUtil = h.pocoes > 0 && !h.vidaCheia

  if (vizinhos.length) {
    const ameaca = vizinhos.reduce((soma, m) => soma + (m.intencao === INTENCAO.GOLPE_PESADO ? 2 : m.intencao === INTENCAO.ATAQUE ? 1 : 0) * m.ataque, 0)
    if (h.vida < h.vidaMaxima * 0.35 && pocaoUtil) return { tipo: COMANDO.POCAO }
    if (vizinhos.some((m) => m.intencao === INTENCAO.GOLPE_PESADO)) return { tipo: COMANDO.DEFENDER }
    if (ameaca > 0 && h.vida < ameaca * 2.5) return { tipo: COMANDO.DEFENDER }
    const alvo = vizinhos.filter((m) => m.intencao !== INTENCAO.DEFESA).sort((a, b) => a.vida - b.vida)[0] ?? vizinhos[0]
    return { tipo: COMANDO.MOVER, dx: alvo.x - pos.x, dy: alvo.y - pos.y }
  }

  if (h.vida < h.vidaMaxima * 0.5 && pocaoUtil) return { tipo: COMANDO.POCAO }

  // Para onde ir: monstro à vista, baú conhecido, casa ainda não explorada, chefe ou saída.
  const conhecido = (x, y) => estado.explorado[chave(mapa, x, y)]
  const armadilha = (x, y) => dungeon.armadilhas.some((a) => a.revelada && a.x === x && a.y === y)
  const passavel = (x, y) => ehChao(mapa, x, y) && conhecido(x, y) && !armadilha(x, y)
  const temMonstro = (x, y) => vivos.some((m) => m.x === x && m.y === y && (visivel(estado, x, y) || m.chefe))
  const naSaida = (x, y) => x === dungeon.saida.x && y === dungeon.saida.y
  const objetivos = [
    (x, y) => saidaAberta(estado) && naSaida(x, y) && conhecido(x, y),
    (x, y) => temMonstro(x, y) && visivel(estado, x, y),
    (x, y) => dungeon.baus.some((b) => !b.aberto && b.x === x && b.y === y) && conhecido(x, y),
    (x, y) => !conhecido(x, y) && DIRECOES.some(({ dx, dy }) => passavel(x + dx, y + dy)),
    (x, y) => dungeon.chefe.vivo && dungeon.chefe.x === x && dungeon.chefe.y === y,
  ]
  // Evita armadilhas conhecidas, a menos que não haja outro caminho.
  const passavelComArmadilha = (x, y) => ehChao(mapa, x, y) && conhecido(x, y)
  for (const andavel of [passavel, passavelComArmadilha]) {
    for (const objetivo of objetivos) {
      const caminho = buscarCaminho(mapa, pos, objetivo, andavel)
      if (caminho?.length) return { tipo: COMANDO.MOVER, dx: caminho[0].x - pos.x, dy: caminho[0].y - pos.y }
    }
  }
  return { tipo: COMANDO.DEFENDER }
}

function explorar(h, d, a) {
  const estado = criarExploracao(h, d)
  while (h.vivo && !estado.saiu && estado.turno < LIMITE_TURNOS) {
    const { consumiu } = executar(estado, decidir(estado), a)
    if (!consumiu) executar(estado, { tipo: COMANDO.DEFENDER }, a)
  }
  if (!estado.saiu) return { venceu: false, travou: h.vivo }
  h.ganharMoedas(recompensaDoChefe(d.nivel, a))
  return { venceu: true, turnos: estado.turno }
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

const turnos = []
let travadas = 0

function partida(armaInicial, a) {
  const h = new Heroi('Bot', armaInicial, COLETE_INICIAL)
  h.ganharPocoes(HEROI.pocoesIniciais)
  for (let dia = -1; dia < SEMANA.length; dia++) {
    if (dia >= 0) compras(h)
    const r = explorar(h, gerarDungeon(dia + 1, a), a)
    if (r.travou) travadas++
    if (!r.venceu) return dia + 1
    turnos.push(r.turnos)
  }
  return SEMANA.length + 1
}

const a = criarAleatorio(2026)
console.log(`${PARTIDAS} partidas por arma (bot com estratégia razoável)\n`)
for (const arma of ARMAS_INICIAIS) {
  const resultados = Array.from({ length: PARTIDAS }, () => partida(arma, a))
  const pct = (n) => `${((n / PARTIDAS) * 100).toFixed(1)}%`.padStart(6)
  const caiuEm = ['Simulador', ...SEMANA].map((nome, i) => `${nome.split('-')[0]} ${pct(resultados.filter((r) => r === i).length)}`)
  console.log(`${arma.nome.padEnd(16)} vitória ${pct(resultados.filter((r) => r > SEMANA.length).length)}`)
  console.log(`  derrotas: ${caiuEm.join(' · ')}\n`)
}
turnos.sort((x, y) => x - y)
console.log(`Turnos por Dungeon: mediana ${turnos[turnos.length >> 1]}, máximo ${turnos.at(-1)}`)
if (travadas) console.log(`ATENÇÃO: ${travadas} Dungeon(s) em que o bot travou (passou de ${LIMITE_TURNOS} turnos).`)
