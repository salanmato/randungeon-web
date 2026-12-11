// Dentro da Dungeon: áreas, combates, baús e a sala do chefe.
import { ACAO, decidirIntencao, resolverTurno } from '../combate.js'
import { recompensaDoChefe } from '../dungeon.js'
import { abrirMochila } from './base.js'

const Um = (p) => (p.genero === 'f' ? 'Uma' : 'Um')

// Devolve true se o herói venceu.
export async function lutar(ui, heroi, monstro, aleatorio) {
  ui.escrever(`${Um(monstro)} ${monstro.nome} apareceu!`, 'perigo')

  while (heroi.vivo && monstro.vivo) {
    const intencao = decidirIntencao(monstro, aleatorio)
    ui.mostrarCombate(monstro, intencao)

    const acao = await ui.escolher(null, [
      { rotulo: 'Atacar', valor: ACAO.ATACAR },
      { rotulo: 'Defender', valor: ACAO.DEFENDER, dica: 'Bloqueia 75% e contra-ataca' },
      {
        rotulo: `Beber poção (${heroi.pocoes})`,
        valor: ACAO.POCAO,
        desabilitada: heroi.pocoes < 1 || heroi.vidaCheia,
      },
    ], { ecoar: false })

    const { eventos } = resolverTurno(heroi, monstro, acao, intencao, aleatorio)
    eventos.forEach((e) => ui.escrever(e.texto, e.tipo))
  }

  ui.esconderCombate()

  if (!heroi.vivo) {
    await ui.dizer(`${heroi.nome} foi nocauteado(a)! Equipe de resgate da Aurora a caminho!`)
    return false
  }
  await ui.dizer(`${monstro.artigo.toUpperCase()} ${monstro.nome} foi derrotad${monstro.artigo}!`)
  return true
}

// Pausa entre as áreas, como no jogo original.
async function descansar(ui, heroi) {
  while (true) {
    const opcao = await ui.escolher('O que deseja fazer antes de seguir?', [
      { rotulo: 'Seguir em frente', valor: 'seguir' },
      {
        rotulo: `Beber uma poção (${heroi.pocoes})`,
        valor: 'pocao',
        desabilitada: heroi.pocoes < 1 || heroi.vidaCheia,
      },
      { rotulo: 'Abrir a mochila', valor: 'mochila' },
    ])
    if (opcao === 'seguir') return
    if (opcao === 'pocao') {
      const r = heroi.usarPocao()
      ui.escrever(r.ok ? `Você recuperou ${r.curado} de vida.` : r.mensagem, r.ok ? 'cura' : 'aviso')
    }
    if (opcao === 'mochila') await abrirMochila(ui, heroi)
  }
}

// Devolve true se o herói limpou a Dungeon.
export async function explorarDungeon(ui, heroi, dungeon, aleatorio) {
  ui.banner(dungeon.nome)
  ui.definirSubtitulo(dungeon.nome)

  for (const [i, area] of dungeon.areas.entries()) {
    ui.separador(`Área ${i + 1} de ${dungeon.areas.length}`)
    const qtd = area.monstros.length
    await ui.dizer(qtd ? `Nessa área há ${qtd} monstro(s)!` : 'Nenhum monstro por aqui... ufa.')

    for (const monstro of area.monstros) {
      const venceu = await lutar(ui, heroi, monstro, aleatorio)
      if (!venceu) return false
    }

    await ui.dizer('Hora de ver o que tem no baú!')
    heroi.ganharMoedas(area.bau.moedas)
    heroi.ganharPocoes(area.bau.pocoes)
    ui.escrever(`+${area.bau.moedas} moedas · +${area.bau.pocoes} poção(ões)`, 'premio')

    await descansar(ui, heroi)
  }

  ui.banner('SALA DO CHEFE')
  await ui.dizer('Chegamos à última área. Respire fundo...')
  const venceu = await lutar(ui, heroi, dungeon.chefe, aleatorio)
  if (!venceu) return false

  const premio = recompensaDoChefe(dungeon.nivel, aleatorio)
  heroi.ganharMoedas(premio)
  if (dungeon.nivel > 0) heroi.dungeonsLimpas.push(dungeon.nome)
  ui.banner('DUNGEON LIMPA!')
  ui.escrever(`Prêmio da DGClean: +${premio} moedas!`, 'premio')
  return true
}
