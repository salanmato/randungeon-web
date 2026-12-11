// Falas da história: tutorial, a chegada na DGClean e os finais.
import { ARMAS_INICIAIS, COLETE_INICIAL, COMBATE, HABILIDADES, HEROI } from '../dados.js'
import { Heroi } from '../entidades.js'

export async function tutorial(ui) {
  await ui.dizer('Antes de mais nada, um tutorial de como jogar!')
  await ui.dizer('Depois de cada fala, clique em "Continuar" ou aperte Enter. Experimente...')
  await ui.dizer('Ótimo!')
  let entendeu = await ui.confirmar('Quando houver uma decisão, as opções aparecem como botões. Você também pode usar as teclas 1, 2, 3... Entendeu?')
  while (!entendeu) {
    entendeu = await ui.confirmar('Acho que você não entendeu, vamos novamente. Entendeu?')
  }
  await ui.dizer('Legal! Podemos começar!')
}

export async function chegada(ui) {
  ui.separador('Processo seletivo')
  const bob = (texto) => ui.dizer(texto, 'Bob')
  await bob('Bem-vindos, candidatos! Hoje estarei com vocês nesse "processo seletivo". Vocês podem me chamar de Bob.')
  await bob('Como vocês já sabem, nós somos a DGClean e nosso trabalho é limpar Dungeons.')
  await bob('Só conseguimos informações sobre elas quando entramos. Então, pode ter qualquer coisa lá dentro.')
  await bob('Teremos 2 testes: hoje, o Simulador. Se passarem, o resto da semana explorando Dungeons de verdade!')

  let nome = await ui.perguntar('Hey! Você, o primeiro da fila. Me diga seu nome:')
  while (!(await ui.confirmar(`Seu nome é ${nome}? Isso mesmo?`))) {
    nome = await ui.perguntar('Pois bem, me diga seu nome:')
  }

  await bob(`${nome}. Venha comigo, vou te mostrar como as coisas funcionam por aqui.`)
  await bob('Tome seu colete. Ele vai aumentar sua resistência lá dentro.')

  const arma = await ui.escolher('Agora vamos escolher uma arma:', ARMAS_INICIAIS.map((a) => ({
    rotulo: `${a.nome} — Ataque ${a.ataque}`,
    dica: HABILIDADES[a.tipo],
    valor: a,
  })))
  await bob(`Boa escolha! Se quiser outra arma depois, fale com o Robson na loja da base.`)

  const heroi = new Heroi(nome, arma, COLETE_INICIAL)
  heroi.ganharPocoes(HEROI.pocoesIniciais)
  ui.definirHeroi(heroi)

  await bob(`Tome aqui ${HEROI.pocoesIniciais} poções. Cada uma recupera ${COMBATE.curaPocao} de vida, mas só funcionam dentro da Dungeon. Baús e a loja têm mais.`)
  await bob('Ao lado está sua ficha de funcionário, ela se atualiza sozinha.')
  await bob('Lá dentro você anda pelo mapa com as setas (ou WASD). Para atacar um monstro, ande na direção dele.')
  await bob('Monstro ao seu lado mostra o que vai fazer: ! vai atacar, ◆ vai se defender. Defender (Espaço) um ataque reduz o dano e contra-ataca!')
  await bob('Cuidado com armadilhas escondidas. E a saída (>) só abre depois que o chefe cair.')
  await bob('Agora, ao Simulador! O nível dele é baixo, fique tranquilo(a).')
  return heroi
}

// Pergunta se o jogador quer continuar. Devolve false se desistir.
export async function querContinuar(ui, heroi) {
  if (await ui.confirmar(`E aí, ${heroi.nome}! O que achou? Preparado(a) para trabalhar conosco?`)) return true
  if (await ui.confirmar('Aqui temos uma boa oportunidade... Você quer mesmo desistir?')) return false
  await ui.dizer('Legal. Então descansa, que amanhã você está de volta.', 'Bob')
  return true
}

function resumo(ui, heroi) {
  ui.escrever(
    `Ficha final: ${heroi.dungeonsLimpas.length} Dungeon(s) limpa(s), ataque ${heroi.ataque}, ` +
      `${heroi.moedas} moedas, ${heroi.arma.nome} e ${heroi.colete.nome}.`,
    'premio',
  )
}

export async function finalDerrota(ui, heroi) {
  ui.banner('FIM DE JOGO')
  await ui.dizer(`${heroi.nome}, você não passou no teste. A equipe do Doutor Chuck vai cuidar de você. Fique tranquilo(a), seus dias serão pagos.`, 'Bob')
  resumo(ui, heroi)
}

export async function finalDesistencia(ui, heroi) {
  ui.banner('ATÉ LOGO')
  await ui.dizer('Poxa, que pena, você parece um(a) candidato(a) promissor(a). Nos vemos por aí!', 'Bob')
  resumo(ui, heroi)
}

export async function finalVitoria(ui, heroi) {
  ui.banner('CONTRATADO(A)!')
  await ui.dizer(`Meus parabéns, ${heroi.nome}! Você sobreviveu à sua primeira semana e passou no teste.`, 'Bob')
  await ui.dizer('Seja bem-vindo(a) oficialmente à DGClean. Te espero na segunda!', 'Bob')
  resumo(ui, heroi)
}
