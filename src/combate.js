// Regras de combate. Funções puras: recebem o estado, aplicam as regras
// e devolvem uma lista de eventos (mensagens) para a interface mostrar.
import { COMBATE, TIPO } from './dados.js'

export const ACAO = Object.freeze({ ATACAR: 'atacar', DEFENDER: 'defender', POCAO: 'pocao' })
export const INTENCAO = Object.freeze({ ATAQUE: 'ataque', DEFESA: 'defesa', GOLPE_PESADO: 'golpePesado' })

// "O Goblin" / "A Fada"
const O = (p) => p.artigo.toUpperCase()

// O monstro decide o que vai fazer ANTES do jogador escolher,
// e a interface mostra essa intenção. Assim, defender vira uma decisão de verdade.
export function decidirIntencao(monstro, aleatorio) {
  const r = aleatorio.proximo()
  if (monstro.chefe) {
    if (r < 0.25) return INTENCAO.GOLPE_PESADO
    if (r < 0.5) return INTENCAO.DEFESA
    return INTENCAO.ATAQUE
  }
  return r < 0.35 ? INTENCAO.DEFESA : INTENCAO.ATAQUE
}

function variar(valor, aleatorio) {
  return valor * aleatorio.variacao(COMBATE.variacaoMin, COMBATE.variacaoMax)
}

// Um golpe do herói, já considerando crítico e a defesa do monstro.
function golpear(heroi, monstro, intencao, aleatorio, registrar, prefixo = '') {
  let dano = variar(heroi.ataque, aleatorio)
  let critico = false
  if (heroi.arma.tipo === TIPO.LONGA && aleatorio.chance(COMBATE.chanceCritico)) {
    dano *= COMBATE.multCritico
    critico = true
  }
  if (intencao === INTENCAO.DEFESA) dano *= COMBATE.danoAtravesDaDefesa

  const causado = monstro.receberDano(dano)
  const extra = critico ? ' GOLPE CRÍTICO!' : ''
  if (intencao === INTENCAO.DEFESA) {
    registrar(`${prefixo}${O(monstro)} ${monstro.nome} se defendeu e sofreu só ${causado} de dano.${extra}`, 'heroi')
  } else {
    registrar(`${prefixo}Você acertou ${monstro.artigo} ${monstro.nome}: ${causado} de dano.${extra}`, 'heroi')
  }
}

export function resolverTurno(heroi, monstro, acao, intencao, aleatorio) {
  const eventos = []
  const registrar = (texto, tipo = 'info') => eventos.push({ texto, tipo })

  // 1. O herói sempre age primeiro.
  if (acao === ACAO.POCAO) {
    const resultado = heroi.usarPocao()
    if (!resultado.ok) {
      registrar(resultado.mensagem, 'aviso')
      return { eventos, turnoConsumido: false }
    }
    registrar(`Você bebeu uma poção e recuperou ${resultado.curado} de vida. (${heroi.pocoes} restantes)`, 'cura')
  } else if (acao === ACAO.ATACAR) {
    golpear(heroi, monstro, intencao, aleatorio, registrar)
    if (monstro.vivo && heroi.arma.tipo === TIPO.ADAGA && aleatorio.chance(COMBATE.chanceSegundoGolpe)) {
      golpear(heroi, monstro, intencao, aleatorio, registrar, 'Golpe duplo! ')
    }
  } else if (acao === ACAO.DEFENDER) {
    registrar('Você levanta a guarda.', 'heroi')
  }

  // 2. Monstro derrotado não age.
  if (!monstro.vivo) return { eventos, turnoConsumido: true }

  // 3. A vez do monstro.
  if (intencao === INTENCAO.DEFESA) {
    if (acao !== ACAO.ATACAR) registrar(`${O(monstro)} ${monstro.nome} fica na defensiva, observando você.`, 'monstro')
    return { eventos, turnoConsumido: true }
  }

  const pesado = intencao === INTENCAO.GOLPE_PESADO
  const defendeu = acao === ACAO.DEFENDER
  let dano = variar(monstro.ataque, aleatorio)
  if (pesado) dano *= COMBATE.multGolpePesado
  if (defendeu) dano *= COMBATE.danoAtravesDaDefesa
  if (heroi.arma.tipo === TIPO.ESCUDO) dano *= COMBATE.reducaoEscudo

  const sofrido = heroi.receberDano(dano)
  const golpe = pesado ? 'um GOLPE PESADO' : 'um ataque'
  if (defendeu) {
    registrar(`${O(monstro)} ${monstro.nome} desferiu ${golpe}, mas você bloqueou! Só ${sofrido} de dano.`, 'monstro')
    if (heroi.vivo) {
      const contra = monstro.receberDano(variar(heroi.ataque * COMBATE.contraAtaque, aleatorio))
      registrar(`Contra-ataque! ${contra} de dano n${monstro.artigo} ${monstro.nome}.`, 'heroi')
    }
  } else {
    registrar(`${O(monstro)} ${monstro.nome} desferiu ${golpe}: ${sofrido} de dano em você.`, 'monstro')
  }

  return { eventos, turnoConsumido: true }
}
