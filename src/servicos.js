// Serviços da base (loja do Robson, enfermaria do Chuck, academia do Jorge).
// Regras puras: cada função tenta fazer a operação e devolve { ok, mensagem }.
import { PRECOS, TREINO } from './dados.js'

export function comprarArma(heroi, arma) {
  if (heroi.possui(arma)) return { ok: false, mensagem: `Você já tem ${arma.nome}.` }
  if (!heroi.pagar(arma.preco)) return { ok: false, mensagem: `Saldo insuficiente! Você tem ${heroi.moedas} moedas.` }
  const { preco, ...semPreco } = arma
  heroi.equiparArma(semPreco)
  return { ok: true, mensagem: `Aqui está: ${arma.nome}. Sua arma antiga foi para a mochila.` }
}

export function comprarColete(heroi, colete) {
  if (heroi.possui(colete)) return { ok: false, mensagem: `Você já tem ${colete.nome}.` }
  if (!heroi.pagar(colete.preco)) return { ok: false, mensagem: `Saldo insuficiente! Você tem ${heroi.moedas} moedas.` }
  const { preco, ...semPreco } = colete
  heroi.equiparColete(semPreco)
  return { ok: true, mensagem: `Aqui está: ${colete.nome}. Seu colete antigo foi para a mochila.` }
}

export function comprarPocoes(heroi, quantidade) {
  const total = quantidade * PRECOS.pocao
  if (!heroi.pagar(total)) return { ok: false, mensagem: `Saldo insuficiente! ${quantidade} poções custam ${total} moedas.` }
  heroi.ganharPocoes(quantidade)
  return { ok: true, mensagem: `${quantidade} poção(ões) por ${total} moedas. Volte sempre!` }
}

export function tratarNaEnfermaria(heroi) {
  if (heroi.vidaCheia) return { ok: false, mensagem: 'Você já está novinho em folha!' }
  if (!heroi.pagar(PRECOS.enfermaria)) return { ok: false, mensagem: `Sinto muito, o tratamento custa ${PRECOS.enfermaria} moedas.` }
  heroi.curar(heroi.vidaMaxima)
  return { ok: true, mensagem: 'Pronto! Vida totalmente restaurada.' }
}

export function treinar(heroi, tipo) {
  if (!heroi.pagar(PRECOS.treino)) {
    return { ok: false, mensagem: `${heroi.nome.toUpperCase()}, SEM MOEDAS, TU VAI TER QUE TREINAR NA PRÁTICA!!!` }
  }
  if (tipo === 'ataque') {
    heroi.ataqueBase += TREINO.ataque
    return { ok: true, mensagem: `TREINO DE FORÇA FINALIZADO!!! +${TREINO.ataque} DE ATAQUE!!!` }
  }
  heroi.vidaBase += TREINO.vida
  return { ok: true, mensagem: `TREINO DE RESISTÊNCIA FINALIZADO!!! +${TREINO.vida} DE VIDA MÁXIMA!!!` }
}
