// Dentro da Dungeon: o jogador anda pelo mapa, turno a turno, até sair ou cair.
import { recompensaDoChefe } from '../dungeon.js'
import { criarExploracao, executar } from '../motor.js'
import { abrirMochila } from './base.js'

// Devolve true se o herói chegou à saída depois de derrotar o chefe.
export async function explorarDungeon(ui, heroi, dungeon, aleatorio) {
  const estado = criarExploracao(heroi, dungeon)
  ui.banner(dungeon.nome)
  ui.definirSubtitulo(dungeon.nome)
  ui.mostrarMapa(estado)
  ui.escrever('Você entrou na Dungeon. Encontre e derrote o chefe; ele guarda a saída (>).')

  while (heroi.vivo && !estado.saiu) {
    const comando = await ui.comandoDoMapa()

    if (comando.tipo === 'mochila') {
      await abrirMochila(ui, heroi)
      ui.atualizarMapa(estado)
      continue
    }

    const { eventos } = executar(estado, comando, aleatorio)
    eventos.forEach((e) => ui.escrever(e.texto, e.tipo))
    ui.atualizarMapa(estado)
  }

  if (!heroi.vivo) {
    await ui.dizer(`${heroi.nome} foi nocauteado(a)! Equipe de resgate da Aurora a caminho!`)
    ui.esconderMapa()
    return false
  }

  ui.esconderMapa()
  const premio = recompensaDoChefe(dungeon.nivel, aleatorio)
  heroi.ganharMoedas(premio)
  if (dungeon.nivel > 0) heroi.dungeonsLimpas.push(dungeon.nome)
  ui.banner('DUNGEON LIMPA!')
  ui.escrever(`Você saiu em ${estado.turno} turnos. Prêmio da DGClean: +${premio} moedas!`, 'premio')
  return true
}
