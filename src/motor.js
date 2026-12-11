// O "motor" da exploração: um turno = uma ação do herói + a vez de todos os monstros.
// Tudo aqui é puro (sem DOM), então dá para testar e simular no Node.
import { decidirIntencao, heroiAtaca, monstroAtaca } from './combate.js'
import { DUNGEON } from './dados.js'
import { adjacente, buscarCaminho, chave, distancia, ehChao } from './mapa.js'
import { calcularVisao } from './visao.js'

export const COMANDO = Object.freeze({ MOVER: 'mover', DEFENDER: 'defender', POCAO: 'pocao' })

export function criarExploracao(heroi, dungeon) {
  const { mapa } = dungeon
  const estado = {
    heroi,
    dungeon,
    pos: { ...dungeon.inicio },
    explorado: new Uint8Array(mapa.largura * mapa.altura),
    visiveis: new Set(),
    turno: 0,
    saiu: false,
  }
  atualizarVisao(estado)
  acordarMonstros(estado, () => {})
  return estado
}

export const monstroEm = (estado, x, y) => estado.dungeon.monstros.find((m) => m.vivo && m.x === x && m.y === y)
export const visivel = (estado, x, y) => estado.visiveis.has(chave(estado.dungeon.mapa, x, y))
export const saidaAberta = (estado) => !estado.dungeon.chefe.vivo

function atualizarVisao(estado) {
  const { mapa } = estado.dungeon
  estado.visiveis = calcularVisao(mapa, estado.pos, DUNGEON.raioVisao)
  for (const k of estado.visiveis) estado.explorado[k] = 1
}

// Monstros que veem o herói acordam e guardam onde ele está.
function acordarMonstros(estado, registrar) {
  for (const m of estado.dungeon.monstros) {
    if (!m.vivo || !visivel(estado, m.x, m.y)) continue
    if (!m.acordado) {
      m.acordado = true
      registrar(`${m.genero === 'f' ? 'Uma' : 'Um'} ${m.nome} te viu!${m.chefe ? ' É o CHEFE da Dungeon!' : ''}`, 'perigo')
    }
    m.ultimaPista = { ...estado.pos }
  }
}

function perceberArmadilhas(estado, aleatorio, registrar) {
  for (const a of estado.dungeon.armadilhas) {
    if (a.revelada || distancia(a, estado.pos) > 2 || !visivel(estado, a.x, a.y)) continue
    if (aleatorio.chance(DUNGEON.chancePerceberArmadilha)) {
      a.revelada = true
      registrar('Você percebeu uma armadilha de espinhos no chão (^).', 'aviso')
    }
  }
}

// O herói entrou numa casa: baú, armadilha, saída.
function pisar(estado, aleatorio, registrar) {
  const { heroi, dungeon, pos } = estado

  const bau = dungeon.baus.find((b) => !b.aberto && b.x === pos.x && b.y === pos.y)
  if (bau) {
    bau.aberto = true
    heroi.ganharMoedas(bau.moedas)
    heroi.ganharPocoes(bau.pocoes)
    registrar(`Baú aberto! +${bau.moedas} moedas, +${bau.pocoes} poção(ões).`, 'premio')
  }

  const armadilha = dungeon.armadilhas.find((a) => a.x === pos.x && a.y === pos.y)
  if (armadilha) {
    const dano = heroi.receberDano(DUNGEON.danoArmadilha(dungeon.nivel) * aleatorio.variacao(0.8, 1.2))
    registrar(
      armadilha.revelada ? `Você atravessou os espinhos: ${dano} de dano.` : `Uma armadilha de espinhos! ${dano} de dano.`,
      'monstro',
    )
    armadilha.revelada = true
  }

  if (pos.x === dungeon.saida.x && pos.y === dungeon.saida.y) {
    if (saidaAberta(estado)) estado.saiu = true
    else registrar('A saída está selada. Derrote o chefe para abri-la!', 'aviso')
  }
}

// Monstro acordado anda uma casa em direção à última pista do herói.
function moverMonstro(estado, m) {
  const { mapa } = estado.dungeon
  const alvo = m.ultimaPista
  if (!alvo) return
  if (m.x === alvo.x && m.y === alvo.y) {
    m.ultimaPista = null // chegou e não achou ninguém
    return
  }
  const caminho = buscarCaminho(
    mapa,
    m,
    (x, y) => x === alvo.x && y === alvo.y,
    (x, y) => ehChao(mapa, x, y),
  )
  const passo = caminho?.[0]
  if (!passo) return
  const ocupado = monstroEm(estado, passo.x, passo.y) || (passo.x === estado.pos.x && passo.y === estado.pos.y)
  if (ocupado) return
  m.x = passo.x
  m.y = passo.y
}

function vezDosMonstros(estado, guarda, aleatorio, registrar) {
  const { heroi } = estado
  for (const m of estado.dungeon.monstros) {
    if (!m.vivo || !heroi.vivo) continue

    if (adjacente(m, estado.pos)) {
      // Cumpre a intenção anunciada (se já tinha uma) e anuncia a próxima.
      if (m.intencao) monstroAtaca(m, heroi, guarda, aleatorio, registrar)
      m.acordado = true
      m.ultimaPista = { ...estado.pos }
      if (m.vivo) m.intencao = decidirIntencao(m, aleatorio)
      continue
    }

    m.intencao = null
    if (!m.acordado) continue
    moverMonstro(estado, m)
    // Chegou ao lado do herói: anuncia o que vai fazer, mas só age no próximo turno.
    if (adjacente(m, estado.pos)) m.intencao = decidirIntencao(m, aleatorio)
  }
}

// Executa um comando do jogador. Devolve { eventos, consumiu }.
// `consumiu` = false quando a ação não gastou o turno (andar contra a parede, poção inútil...).
export function executar(estado, comando, aleatorio) {
  const eventos = []
  const registrar = (texto, tipo = 'info') => eventos.push({ texto, tipo })
  const { heroi, dungeon } = estado
  let guarda = false

  if (comando.tipo === COMANDO.MOVER) {
    const x = estado.pos.x + comando.dx
    const y = estado.pos.y + comando.dy
    const alvo = monstroEm(estado, x, y)
    if (alvo) {
      heroiAtaca(heroi, alvo, aleatorio, registrar)
      if (alvo === dungeon.chefe && !alvo.vivo) registrar('O chefe caiu! A saída (>) está aberta.', 'premio')
    } else if (ehChao(dungeon.mapa, x, y)) {
      estado.pos = { x, y }
      pisar(estado, aleatorio, registrar)
    } else {
      return { eventos, consumiu: false }
    }
  } else if (comando.tipo === COMANDO.DEFENDER) {
    guarda = true
    registrar('Você levanta a guarda.', 'heroi')
  } else if (comando.tipo === COMANDO.POCAO) {
    const r = heroi.usarPocao()
    if (!r.ok) {
      registrar(r.mensagem, 'aviso')
      return { eventos, consumiu: false }
    }
    registrar(`Você bebeu uma poção e recuperou ${r.curado} de vida. (${heroi.pocoes} restantes)`, 'cura')
  }

  if (!estado.saiu && heroi.vivo) {
    // A visão só depende da posição do herói: atualiza antes, para os monstros
    // perseguirem onde ele está agora (e não onde estava no turno passado).
    atualizarVisao(estado)
    acordarMonstros(estado, registrar)
    vezDosMonstros(estado, guarda, aleatorio, registrar)
    perceberArmadilhas(estado, aleatorio, registrar)
  }
  estado.turno++
  return { eventos, consumiu: true }
}
