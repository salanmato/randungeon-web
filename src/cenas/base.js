// A base da DGClean: loja do Robson, enfermaria do Chuck, academia do Jorge e mochila.
import { ARMAS_LOJA, COLETES_LOJA, HABILIDADES, PRECOS, TREINO } from '../dados.js'
import { comprarArma, comprarColete, comprarPocoes, tratarNaEnfermaria, treinar } from '../servicos.js'

const VOLTAR = { rotulo: 'Voltar', valor: null }

function mostrarResultado(ui, resultado) {
  ui.escrever(resultado.mensagem, resultado.ok ? 'sucesso' : 'aviso')
}

function opcaoDeItem(heroi, item, descricao) {
  const jaTem = heroi.possui(item)
  return {
    rotulo: `${item.nome} — ${item.preco} moedas`,
    dica: jaTem ? 'Você já tem' : descricao,
    valor: item,
    desabilitada: jaTem || heroi.moedas < item.preco,
  }
}

async function loja(ui, heroi) {
  ui.escrever('Bem-vindo à loja de equipamentos! Me chamo Robson e vou te atender!', 'fala', 'Robson')

  while (true) {
    const secao = await ui.escolher(`O que deseja? (você tem ${heroi.moedas} moedas)`, [
      { rotulo: 'Armas', valor: 'armas' },
      { rotulo: 'Coletes', valor: 'coletes' },
      { rotulo: 'Poções', valor: 'pocoes', dica: `${PRECOS.pocao} moedas cada` },
      { rotulo: 'Sair da loja', valor: null },
    ])
    if (!secao) return

    if (secao === 'armas') {
      const arma = await ui.escolher('Armas? Okay! Vou te mostrar o que tenho aqui.', [
        ...ARMAS_LOJA.map((a) => opcaoDeItem(heroi, a, `Ataque ${a.ataque} · ${HABILIDADES[a.tipo]}`)),
        VOLTAR,
      ])
      if (arma) mostrarResultado(ui, comprarArma(heroi, arma))
    }

    if (secao === 'coletes') {
      const colete = await ui.escolher('Coletes? Okay! Vou te mostrar o que tenho aqui.', [
        ...COLETES_LOJA.map((c) => opcaoDeItem(heroi, c, `Vida +${c.vida}`)),
        VOLTAR,
      ])
      if (colete) mostrarResultado(ui, comprarColete(heroi, colete))
    }

    if (secao === 'pocoes') {
      const qtd = await ui.escolher('Quantas poções vai querer?', [
        ...[1, 2, 3, 5].map((n) => ({
          rotulo: `${n} — ${n * PRECOS.pocao} moedas`,
          valor: n,
          desabilitada: heroi.moedas < n * PRECOS.pocao,
        })),
        VOLTAR,
      ])
      if (qtd) mostrarResultado(ui, comprarPocoes(heroi, qtd))
    }
  }
}

async function enfermaria(ui, heroi) {
  await ui.dizer('Você é recebido por um pequeno cachorro caramelo...')
  ui.escrever('Bem-vindo à Enfermaria, eu sou o Chuck. Se humanos podem cuidar de animais, eu posso cuidar de humanos.', 'fala', 'Chuck')

  if (heroi.vidaCheia) {
    await ui.dizer('Você me parece ótimo! Volte quando precisar.', 'Chuck')
    return
  }
  const quer = await ui.confirmar(`Por ${PRECOS.enfermaria} moedas eu restauro toda a sua vida. Deseja?`)
  if (quer) mostrarResultado(ui, tratarNaEnfermaria(heroi))
  else ui.escrever('Certo! Quando precisar é só chamar.', 'fala', 'Chuck')
}

async function academia(ui, heroi) {
  await ui.dizer('DANCE MUSIC TOCANDO ALTO!!!')
  ui.escrever('BEM-VINDO À ZONA DE TREINAMENTO!!! MEU NOME É JORGE E VOU TE AJUDAR A FICAR MAIS FORTE!!!', 'fala', 'Jorge')

  while (true) {
    const tipo = await ui.escolher(`E AÍ ${heroi.nome.toUpperCase()}, QUAL VAI SER? (${PRECOS.treino} MOEDAS CADA TREINO)`, [
      { rotulo: 'Treino de força', valor: 'ataque', dica: `+${TREINO.ataque} ataque` },
      { rotulo: 'Treino de resistência', valor: 'vida', dica: `+${TREINO.vida} vida máxima` },
      { rotulo: 'Arregar (fugir da academia)', valor: null },
    ])
    if (!tipo) {
      ui.escrever('ENTENDO! NEM TODO MUNDO TEM DISPOSIÇÃO PRA TREINAR COMIGO!', 'fala', 'Jorge')
      return
    }
    const r = treinar(heroi, tipo)
    ui.escrever(r.mensagem, r.ok ? 'sucesso' : 'aviso', 'Jorge')
    if (r.ok) ui.escrever('TÁ CHORANDO DEPOIS DE UM TREINO LEVE DESSE?!?!', 'fala', 'Jorge')
    else return
  }
}

export async function abrirMochila(ui, heroi) {
  while (true) {
    const { armas, coletes } = heroi.mochila
    const opcao = await ui.escolher('Abrindo a mochila...', [
      { rotulo: 'Trocar arma', valor: 'arma', desabilitada: !armas.length, dica: `${armas.length} na mochila` },
      { rotulo: 'Trocar colete', valor: 'colete', desabilitada: !coletes.length, dica: `${coletes.length} na mochila` },
      { rotulo: 'Fechar mochila', valor: null },
    ])
    if (!opcao) return

    if (opcao === 'arma') {
      const i = await ui.escolher('Por qual arma deseja trocar?', [
        ...armas.map((a, i) => ({ rotulo: a.nome, dica: `Ataque ${a.ataque} · ${HABILIDADES[a.tipo]}`, valor: i })),
        VOLTAR,
      ])
      if (i !== null) {
        heroi.trocarArma(i)
        ui.escrever(`Você equipou ${heroi.arma.nome}.`, 'sucesso')
      }
    } else {
      const i = await ui.escolher('Por qual colete deseja trocar?', [
        ...coletes.map((c, i) => ({ rotulo: c.nome, dica: `Vida +${c.vida}`, valor: i })),
        VOLTAR,
      ])
      if (i !== null) {
        heroi.trocarColete(i)
        ui.escrever(`Você equipou ${heroi.colete.nome}.`, 'sucesso')
      }
    }
  }
}

export async function visitarBase(ui, heroi) {
  ui.definirSubtitulo('Base da DGClean')
  await ui.dizer('Você está na praça central da nossa base.')

  while (true) {
    const destino = await ui.escolher('Onde deseja ir?', [
      { rotulo: 'Loja de Equipamentos', valor: 'loja', dica: 'Robson' },
      { rotulo: 'Enfermaria', valor: 'enfermaria', dica: `Chuck · ${PRECOS.enfermaria} moedas` },
      { rotulo: 'Zona de Treinamento', valor: 'academia', dica: `Jorge · ${PRECOS.treino} moedas` },
      { rotulo: 'Mochila', valor: 'mochila' },
      { rotulo: 'Partir para a Dungeon', valor: null },
    ])
    if (!destino) {
      ui.escrever('Okay, hora de visitar uma Dungeon!')
      return
    }
    ui.separador('')
    if (destino === 'loja') await loja(ui, heroi)
    if (destino === 'enfermaria') await enfermaria(ui, heroi)
    if (destino === 'academia') await academia(ui, heroi)
    if (destino === 'mochila') await abrirMochila(ui, heroi)
  }
}
