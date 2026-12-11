// A interface substitui o prompt-sync do jogo original.
// Cada pergunta devolve uma Promise, então as cenas podem ser escritas
// de forma sequencial com await, como no jogo de terminal:
//
//   await ui.dizer('Olá!')
//   const sim = await ui.confirmar('Vamos lá?')

import { INTENCAO } from './combate.js'
import { DesenhoMapa } from './desenho.js'
import { chave, distancia } from './mapa.js'
import { COMANDO } from './motor.js'

const MAX_MENSAGENS = 200

const $ = (seletor) => document.querySelector(seletor)

function el(tag, classe, texto) {
  const e = document.createElement(tag)
  if (classe) e.className = classe
  if (texto !== undefined) e.textContent = texto
  return e
}

function barra(atual, maximo, classe) {
  const caixa = el('div', `barra ${classe}`)
  const preenchida = el('div', 'barra-preenchida')
  preenchida.style.width = `${Math.max(0, Math.min(100, (atual / maximo) * 100))}%`
  caixa.append(preenchida, el('span', 'barra-texto', `${atual} / ${maximo}`))
  return caixa
}

const DESCRICAO_INTENCAO = {
  // os mesmos símbolos que aparecem no mapa
  [INTENCAO.ATAQUE]: { texto: '! Vai atacar', classe: 'intencao-ataque' },
  [INTENCAO.DEFESA]: { texto: '◆ Vai se defender', classe: 'intencao-defesa' },
  [INTENCAO.GOLPE_PESADO]: { texto: '!! GOLPE PESADO', classe: 'intencao-pesado' },
}

export class Interface {
  constructor() {
    this.log = $('#log')
    this.acoes = $('#acoes')
    this.ficha = $('#ficha')
    this.combate = $('#combate')
    this.subtitulo = $('#subtitulo')
    this.palco = $('#palco')
    this.areaMapa = $('#area-mapa')
    this.desenho = new DesenhoMapa($('#mapa'))
    this.heroi = null
    this.atalhos = null
    this.permitirRepetir = false

    document.addEventListener('keydown', (e) => {
      if (!this.atalhos || e.target.tagName === 'INPUT' || (e.repeat && !this.permitirRepetir)) return
      const acao = this.atalhos[e.key]
      if (acao) {
        e.preventDefault()
        acao()
      }
    })
  }

  // ---------- mensagens ----------

  escrever(texto, tipo = 'narracao', quem) {
    const p = el('p', `msg msg-${tipo}`)
    if (quem) p.append(el('strong', 'quem', `${quem}: `))
    p.append(texto)
    this.log.append(p)
    while (this.log.children.length > MAX_MENSAGENS) this.log.firstChild.remove()
    this.rolar()
    this.atualizarFicha()
  }

  separador(texto) {
    this.log.append(el('div', 'separador', texto))
    this.rolar()
  }

  banner(texto) {
    this.log.append(el('div', 'banner', texto))
    this.rolar()
  }

  // Mantém o log sempre mostrando a última mensagem.
  rolar() {
    this.log.scrollTop = this.log.scrollHeight
  }

  // Escreve e espera o jogador clicar em "Continuar" (ou apertar Enter/Espaço).
  async dizer(texto, quem) {
    this.escrever(texto, quem ? 'fala' : 'narracao', quem)
    await this.continuar()
  }

  continuar(rotulo = 'Continuar ▸') {
    return this.escolher(null, [{ rotulo, valor: true }], { ecoar: false })
  }

  // ---------- decisões ----------

  // opcoes: [{ rotulo, valor, dica?, desabilitada? }]
  escolher(pergunta, opcoes, { ecoar = true } = {}) {
    if (pergunta) this.escrever(pergunta, 'pergunta')
    return new Promise((resolve) => {
      this.acoes.replaceChildren()
      this.atalhos = {}

      const finalizar = (opcao) => {
        this.acoes.replaceChildren()
        this.atalhos = null
        if (ecoar) this.escrever(`› ${opcao.rotulo}`, 'escolha')
        resolve(opcao.valor)
      }

      opcoes.forEach((opcao, i) => {
        const botao = el('button', 'botao')
        const tecla = opcoes.length > 1 && i < 9 ? String(i + 1) : null
        if (tecla) botao.append(el('kbd', null, tecla))
        botao.append(el('span', 'rotulo', opcao.rotulo))
        if (opcao.dica) botao.append(el('span', 'dica', opcao.dica))
        botao.disabled = Boolean(opcao.desabilitada)
        botao.addEventListener('click', () => finalizar(opcao))
        this.acoes.append(botao)
        if (!opcao.desabilitada && tecla) this.atalhos[tecla] = () => finalizar(opcao)
      })

      if (opcoes.length === 1) {
        this.atalhos.Enter = this.atalhos[' '] = () => finalizar(opcoes[0])
      }
      this.acoes.querySelector('button:not(:disabled)')?.focus({ preventScroll: true })
      this.rolar()
    })
  }

  async confirmar(pergunta) {
    return this.escolher(pergunta, [
      { rotulo: 'Sim', valor: true },
      { rotulo: 'Não', valor: false },
    ])
  }

  perguntar(pergunta, { maximo = 20 } = {}) {
    this.escrever(pergunta, 'pergunta')
    return new Promise((resolve) => {
      this.atalhos = null
      const form = el('form', 'formulario')
      const input = el('input')
      input.maxLength = maximo
      input.autocomplete = 'off'
      input.setAttribute('aria-label', pergunta)
      const botao = el('button', 'botao', 'OK')
      form.append(input, botao)
      form.addEventListener('submit', (e) => {
        e.preventDefault()
        const valor = input.value.trim()
        if (!valor) return input.focus()
        this.acoes.replaceChildren()
        this.escrever(`› ${valor}`, 'escolha')
        resolve(valor)
      })
      this.acoes.replaceChildren(form)
      input.focus()
    })
  }

  // ---------- painéis ----------

  definirHeroi(heroi) {
    this.heroi = heroi
    this.atualizarFicha()
  }

  definirSubtitulo(texto) {
    this.subtitulo.textContent = texto
  }

  atualizarFicha() {
    const h = this.heroi
    if (!h) {
      this.ficha.replaceChildren(el('p', 'vazio', 'Sua ficha aparece aqui depois da contratação.'))
      return
    }
    const linha = (rotulo, valor, dica) => {
      const d = el('div', 'linha')
      d.append(el('span', 'rotulo', rotulo), el('span', 'valor', valor))
      if (dica) d.append(el('span', 'dica', dica))
      return d
    }
    this.ficha.replaceChildren(
      el('h2', null, h.nome),
      barra(h.vida, h.vidaMaxima, 'barra-vida'),
      linha('Ataque', String(h.ataque)),
      linha('Moedas', String(h.moedas)),
      linha('Poções', String(h.pocoes)),
      el('h3', null, 'Equipamento'),
      linha('Arma', h.arma.nome, `+${h.arma.ataque} ataque · ${h.habilidade}`),
      linha('Colete', h.colete.nome, `+${h.colete.vida} vida`),
      linha('Mochila', `${h.mochila.armas.length + h.mochila.coletes.length} item(ns)`),
      el('h3', null, 'Histórico'),
      linha('Dungeons limpas', String(h.dungeonsLimpas.length)),
    )
  }

  // ---------- mapa (dentro da Dungeon) ----------

  mostrarMapa(estado) {
    this.palco.classList.add('modo-mapa')
    this.areaMapa.hidden = false
    this.desenho.redimensionar()
    this.atualizarMapa(estado)
    this.rolar()
  }

  atualizarMapa(estado) {
    this.desenho.desenhar(estado)
    this.mostrarInimigos(estado)
    this.atualizarFicha()
  }

  esconderMapa() {
    this.palco.classList.remove('modo-mapa')
    this.areaMapa.hidden = true
    this.combate.hidden = true
    this.rolar()
  }

  // Espera o jogador escolher uma ação no mapa (teclado ou botões).
  comandoDoMapa() {
    return new Promise((resolve) => {
      const fim = (comando) => {
        this.atalhos = null
        this.permitirRepetir = false
        this.acoes.replaceChildren()
        resolve(comando)
      }
      const mover = (dx, dy) => () => fim({ tipo: COMANDO.MOVER, dx, dy })
      const defender = () => fim({ tipo: COMANDO.DEFENDER })
      const pocao = () => fim({ tipo: COMANDO.POCAO })
      const mochila = () => fim({ tipo: 'mochila' })
      const h = this.heroi
      const podeBeber = h.pocoes > 0 && !h.vidaCheia

      const cima = mover(0, -1)
      const baixo = mover(0, 1)
      const esquerda = mover(-1, 0)
      const direita = mover(1, 0)
      this.atalhos = {
        ArrowUp: cima, w: cima, W: cima,
        ArrowDown: baixo, s: baixo, S: baixo,
        ArrowLeft: esquerda, a: esquerda, A: esquerda,
        ArrowRight: direita, d: direita, D: direita,
        ' ': defender,
        m: mochila, M: mochila,
      }
      if (podeBeber) this.atalhos.p = this.atalhos.P = pocao
      this.permitirRepetir = true

      const seta = (texto, rotulo, acao, area) => {
        const b = el('button', 'botao seta', texto)
        b.setAttribute('aria-label', rotulo)
        b.style.gridArea = area
        b.addEventListener('click', acao)
        return b
      }
      const dpad = el('div', 'dpad')
      dpad.append(
        seta('▲', 'Andar para cima', cima, 'cima'),
        seta('◀', 'Andar para a esquerda', esquerda, 'esq'),
        seta('▼', 'Andar para baixo', baixo, 'baixo'),
        seta('▶', 'Andar para a direita', direita, 'dir'),
      )

      const acao = (rotulo, tecla, fn, desabilitada = false) => {
        const b = el('button', 'botao')
        b.append(el('kbd', null, tecla), el('span', 'rotulo', rotulo))
        b.disabled = desabilitada
        b.addEventListener('click', fn)
        return b
      }
      const extras = el('div', 'acoes-mapa')
      extras.append(
        acao('Defender', 'Espaço', defender),
        acao(`Poção (${h.pocoes})`, 'P', pocao, !podeBeber),
        acao('Mochila', 'M', mochila),
      )
      this.acoes.replaceChildren(dpad, extras)
    })
  }

  // Painel lateral com os monstros à vista: vida e o que pretendem fazer.
  mostrarInimigos(estado) {
    const { mapa, monstros } = estado.dungeon
    const vistos = monstros
      .filter((m) => m.vivo && estado.visiveis.has(chave(mapa, m.x, m.y)))
      .sort((a, b) => distancia(a, estado.pos) - distancia(b, estado.pos))
      .slice(0, 4)

    if (!vistos.length) {
      this.combate.hidden = true
      return
    }
    const itens = vistos.map((m) => {
      const info = m.intencao
        ? DESCRICAO_INTENCAO[m.intencao]
        : { texto: m.acordado ? 'Se aproximando' : 'Dormindo', classe: 'intencao-neutra' }
      const item = el('div', 'inimigo')
      const cabeca = el('div', 'combate-cabeca')
      cabeca.append(el('h4', null, `${m.letra} · ${m.nome}`), el('span', `intencao ${info.classe}`, info.texto))
      item.append(
        cabeca,
        barra(m.vida, m.vidaMaxima, m.chefe ? 'barra-chefe' : 'barra-monstro'),
        el('p', 'combate-ataque', `Ataque ${m.ataque}${m.chefe ? ' · CHEFE' : ''}`),
      )
      return item
    })
    this.combate.replaceChildren(el('h3', null, 'Inimigos à vista'), ...itens)
    this.combate.hidden = false
  }

  limpar() {
    this.log.replaceChildren()
  }
}
