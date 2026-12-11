// O roteiro do jogo, do tutorial até o fim da semana.
import { SEMANA } from './dados.js'
import { gerarDungeon } from './dungeon.js'
import { apagarSave, carregar, marcarTutorialVisto, salvar, tutorialVisto } from './save.js'
import { visitarBase } from './cenas/base.js'
import { explorarDungeon } from './cenas/exploracao.js'
import { chegada, finalDerrota, finalDesistencia, finalVitoria, querContinuar, tutorial } from './cenas/historia.js'

// Primeiro dia: tutorial, contratação e simulador.
// Devolve o herói, ou null se o jogo terminou ali.
async function novoJogo(ui, aleatorio) {
  if (!tutorialVisto() || !(await ui.confirmar('Você já jogou antes. Pular o tutorial?'))) {
    await tutorial(ui)
    marcarTutorialVisto()
  }

  const heroi = await chegada(ui)
  const simulador = gerarDungeon(0, aleatorio)
  const passou = await explorarDungeon(ui, heroi, simulador, aleatorio)

  if (!passou) {
    await finalDerrota(ui, heroi)
    return null
  }
  await ui.dizer('Meus parabéns! Você sobreviveu ao Simulador e passou no teste.', 'Bob')
  if (!(await querContinuar(ui, heroi))) {
    await finalDesistencia(ui, heroi)
    return null
  }
  return heroi
}

async function semana(ui, heroi, primeiroDia, aleatorio) {
  for (let dia = primeiroDia; dia < SEMANA.length; dia++) {
    salvar(heroi, dia)
    ui.separador(SEMANA[dia])
    ui.definirSubtitulo(`${SEMANA[dia]} · dia ${dia + 1} de ${SEMANA.length}`)
    await ui.dizer(`Um novo dia começa: ${SEMANA[dia]}.`)
    await ui.dizer('Antes de entrar na Dungeon, que tal um passeio pela nossa base?', 'Bob')

    await visitarBase(ui, heroi)

    // O nível da Dungeon é o número do dia: 1 na segunda, 5 na sexta.
    const dungeon = gerarDungeon(dia + 1, aleatorio)
    await ui.dizer(`Hoje é uma Dungeon no bioma ${dungeon.bioma}, nível ${dungeon.nivel}.`, 'Bob')
    await ui.dizer(
      dungeon.nivel < 3
        ? 'Não vá achando que será fácil, tome cuidado.'
        : 'É um desafio, mas confio em você! A equipe de resgate da Aurora está a postos.',
      'Bob',
    )

    const venceu = await explorarDungeon(ui, heroi, dungeon, aleatorio)
    if (!venceu) return false
    await ui.dizer('Mal posso esperar para ver você limpando as próximas!', 'Bob')
  }
  return true
}

export async function jogar(ui, aleatorio) {
  let heroi = null
  let primeiroDia = 0

  const salvo = carregar()
  if (salvo) {
    const continuar = await ui.escolher('Encontramos um jogo salvo.', [
      { rotulo: `Continuar com ${salvo.heroi.nome}`, valor: true, dica: SEMANA[salvo.dia] },
      { rotulo: 'Começar do zero', valor: false },
    ])
    if (continuar) {
      heroi = salvo.heroi
      primeiroDia = salvo.dia
      ui.definirHeroi(heroi)
    }
  }

  if (!heroi) {
    apagarSave()
    heroi = await novoJogo(ui, aleatorio)
  }

  if (heroi) {
    const sobreviveu = await semana(ui, heroi, primeiroDia, aleatorio)
    if (sobreviveu) await finalVitoria(ui, heroi)
    else await finalDerrota(ui, heroi)
  }

  apagarSave()
  ui.definirSubtitulo('Fim de jogo')
  await ui.continuar('Jogar novamente ↻')
}
