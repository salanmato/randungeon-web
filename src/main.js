import { criarAleatorio } from './aleatorio.js'
import { jogar } from './jogo.js'
import { apagarSave } from './save.js'
import { Interface } from './ui.js'

const ui = new Interface()

document.querySelector('#novo-jogo').addEventListener('click', () => {
  if (confirm('Começar um novo jogo? O progresso salvo será apagado.')) {
    apagarSave()
    location.reload()
  }
})

async function loop() {
  while (true) {
    ui.limpar()
    ui.definirHeroi(null)
    ui.esconderCombate()
    ui.definirSubtitulo('Processo seletivo')
    await jogar(ui, criarAleatorio())
  }
}

loop()
