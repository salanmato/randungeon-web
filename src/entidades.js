import { COMBATE, HABILIDADES, HEROI } from './dados.js'

// Base para todos que lutam no jogo.
export class Personagem {
  constructor(nome, genero = 'm') {
    this.nome = nome
    this.genero = genero
    this.vida = 0
  }

  get vidaMaxima() {
    throw new Error('vidaMaxima precisa ser definida na subclasse')
  }

  get vivo() {
    return this.vida > 0
  }

  // Aplica dano (nunca deixa a vida abaixo de 0) e devolve o dano real.
  receberDano(quantidade) {
    const dano = Math.min(this.vida, Math.max(0, Math.round(quantidade)))
    this.vida -= dano
    return dano
  }

  // Cura até o máximo e devolve quanto foi curado de fato.
  curar(quantidade) {
    const antes = this.vida
    this.vida = Math.min(this.vidaMaxima, this.vida + quantidade)
    return this.vida - antes
  }

  // "o Goblin" / "a Fada"
  get artigo() {
    return this.genero === 'f' ? 'a' : 'o'
  }
}

export class Monstro extends Personagem {
  constructor({ nome, genero, nivel, vida, ataque, chefe = false, x = 0, y = 0 }) {
    super(nome, genero)
    this.nivel = nivel
    this._vidaMaxima = vida
    this.ataque = ataque
    this.chefe = chefe
    this.vida = vida
    // no mapa
    this.x = x
    this.y = y
    this.acordado = false // dorme até ver o herói
    this.intencao = null // o que vai fazer no próximo turno (só quando está ao lado do herói)
    this.ultimaPista = null // última posição em que viu o herói
  }

  // Letra usada no mapa: G de Goblin, T de Troll...
  get letra() {
    return this.chefe ? this.nome[0].toUpperCase() : this.nome[0].toLowerCase()
  }

  get vidaMaxima() {
    return this._vidaMaxima
  }
}

export class Heroi extends Personagem {
  constructor(nome, arma, colete) {
    super(nome)
    this.vidaBase = HEROI.vidaBase
    this.ataqueBase = HEROI.ataqueBase
    this.arma = { ...arma }
    this.colete = { ...colete }
    this.mochila = { armas: [], coletes: [] }
    this.pocoes = 0
    this.moedas = 0
    this.dungeonsLimpas = []
    this.vida = this.vidaMaxima
  }

  // A vida máxima é a vida base + o bônus do colete.
  get vidaMaxima() {
    return this.vidaBase + this.colete.vida
  }

  // O ataque é o ataque base + o ataque da arma.
  get ataque() {
    return this.ataqueBase + this.arma.ataque
  }

  get habilidade() {
    return HABILIDADES[this.arma.tipo]
  }

  get vidaCheia() {
    return this.vida >= this.vidaMaxima
  }

  usarPocao() {
    if (this.pocoes < 1) return { ok: false, mensagem: 'Eita, você está sem poções!' }
    if (this.vidaCheia) return { ok: false, mensagem: 'Sua vida já está cheia, guarde a poção.' }
    this.pocoes--
    return { ok: true, curado: this.curar(COMBATE.curaPocao) }
  }

  ganharPocoes(qtd) {
    this.pocoes += qtd
  }

  ganharMoedas(qtd) {
    this.moedas += qtd
  }

  // Tenta pagar; devolve true se conseguiu.
  pagar(qtd) {
    if (qtd > this.moedas) return false
    this.moedas -= qtd
    return true
  }

  possui(item) {
    const todos = [this.arma, this.colete, ...this.mochila.armas, ...this.mochila.coletes]
    return todos.some((i) => i.nome === item.nome)
  }

  // Equipa uma arma nova e guarda a atual na mochila.
  equiparArma(arma) {
    this.mochila.armas.push(this.arma)
    this.arma = { ...arma }
  }

  equiparColete(colete) {
    this.mochila.coletes.push(this.colete)
    this.colete = { ...colete }
    this.vida = Math.min(this.vida, this.vidaMaxima)
  }

  // Troca a arma equipada pela que está na posição `indice` da mochila.
  trocarArma(indice) {
    const [nova] = this.mochila.armas.splice(indice, 1)
    if (nova) this.equiparArma(nova)
  }

  trocarColete(indice) {
    const [novo] = this.mochila.coletes.splice(indice, 1)
    if (novo) this.equiparColete(novo)
  }

  // Salvar / carregar
  toJSON() {
    const { nome, vida, vidaBase, ataqueBase, arma, colete, mochila, pocoes, moedas, dungeonsLimpas } = this
    return { nome, vida, vidaBase, ataqueBase, arma, colete, mochila, pocoes, moedas, dungeonsLimpas }
  }

  static fromJSON(dados) {
    const heroi = new Heroi(dados.nome, dados.arma, dados.colete)
    Object.assign(heroi, dados)
    return heroi
  }
}
