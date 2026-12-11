// Regras de combate. Funções puras: recebem os lutadores, aplicam as regras
// e registram mensagens com `registrar(texto, tipo)`.
import { COMBATE, TIPO } from './dados.js'

export const INTENCAO = Object.freeze({ ATAQUE: 'ataque', DEFESA: 'defesa', GOLPE_PESADO: 'golpePesado' })

// "O Goblin" / "A Fada"
const O = (p) => p.artigo.toUpperCase()

// Um monstro ao lado do herói decide o que vai fazer no próximo turno,
// e o mapa mostra essa intenção. Assim, defender vira uma decisão de verdade.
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

function golpear(heroi, monstro, aleatorio, registrar, prefixo = '') {
  let dano = variar(heroi.ataque, aleatorio)
  let critico = false
  if (heroi.arma.tipo === TIPO.LONGA && aleatorio.chance(COMBATE.chanceCritico)) {
    dano *= COMBATE.multCritico
    critico = true
  }
  const defendendo = monstro.intencao === INTENCAO.DEFESA
  if (defendendo) dano *= COMBATE.danoAtravesDaDefesa

  const causado = monstro.receberDano(dano)
  const extra = critico ? ' CRÍTICO!' : ''
  if (defendendo) {
    registrar(`${prefixo}${O(monstro)} ${monstro.nome} se defendeu e sofreu só ${causado}.${extra}`, 'heroi')
  } else {
    registrar(`${prefixo}Você acertou ${monstro.artigo} ${monstro.nome}: ${causado} de dano.${extra}`, 'heroi')
  }
}

// O herói ataca um monstro (andando "contra" ele no mapa).
export function heroiAtaca(heroi, monstro, aleatorio, registrar) {
  golpear(heroi, monstro, aleatorio, registrar)
  if (monstro.vivo && heroi.arma.tipo === TIPO.ADAGA && aleatorio.chance(COMBATE.chanceSegundoGolpe)) {
    golpear(heroi, monstro, aleatorio, registrar, 'Golpe duplo! ')
  }
  if (!monstro.vivo) registrar(`${O(monstro)} ${monstro.nome} foi derrotad${monstro.artigo}!`, 'sucesso')
}

// O monstro cumpre a intenção que anunciou. `guarda` = o herói escolheu defender neste turno.
export function monstroAtaca(monstro, heroi, guarda, aleatorio, registrar) {
  if (monstro.intencao === INTENCAO.DEFESA || !monstro.intencao) return

  const pesado = monstro.intencao === INTENCAO.GOLPE_PESADO
  let dano = variar(monstro.ataque, aleatorio)
  if (pesado) dano *= COMBATE.multGolpePesado
  if (guarda) dano *= COMBATE.danoAtravesDaDefesa
  if (heroi.arma.tipo === TIPO.ESCUDO) dano *= COMBATE.reducaoEscudo

  const sofrido = heroi.receberDano(dano)
  const golpe = pesado ? 'um GOLPE PESADO' : 'um ataque'
  if (!guarda) {
    registrar(`${O(monstro)} ${monstro.nome} desferiu ${golpe}: ${sofrido} de dano em você.`, 'monstro')
    return
  }
  registrar(`${O(monstro)} ${monstro.nome} desferiu ${golpe}, mas você bloqueou! Só ${sofrido} de dano.`, 'monstro')
  if (heroi.vivo) {
    const contra = monstro.receberDano(variar(heroi.ataque * COMBATE.contraAtaque, aleatorio))
    registrar(`Contra-ataque! ${contra} de dano n${monstro.artigo} ${monstro.nome}.`, 'heroi')
    if (!monstro.vivo) registrar(`${O(monstro)} ${monstro.nome} foi derrotad${monstro.artigo}!`, 'sucesso')
  }
}
