// Todos os números e tabelas do jogo ficam aqui.
// Para balancear o jogo, mexa só neste arquivo.

export const TIPO = Object.freeze({
  ADAGA: 'Adaga',
  ESCUDO: 'Espada e Escudo',
  LONGA: 'Espada Longa',
})

export const HABILIDADES = Object.freeze({
  [TIPO.ADAGA]: 'Chance de 40% de atacar uma segunda vez',
  [TIPO.ESCUDO]: 'Recebe 10% menos dano',
  [TIPO.LONGA]: 'Chance de 25% de golpe crítico (dano x1,75)',
})

export const HEROI = Object.freeze({ vidaBase: 100, ataqueBase: 10, pocoesIniciais: 2 })

export const COMBATE = Object.freeze({
  variacaoMin: 0.9, // todo dano varia entre 90% e 110%
  variacaoMax: 1.1,
  chanceSegundoGolpe: 0.4, // Adaga
  chanceCritico: 0.25, // Espada Longa
  multCritico: 1.75,
  reducaoEscudo: 0.9, // Espada e Escudo: recebe 90% do dano
  danoAtravesDaDefesa: 0.25, // quem se defende recebe só 25% do dano
  contraAtaque: 0.5, // defender um ataque devolve 50% do seu ataque
  multGolpePesado: 2, // chefes às vezes preparam um golpe pesado
  curaPocao: 60,
})

export const PRECOS = Object.freeze({ pocao: 10, enfermaria: 20, treino: 15 })
export const TREINO = Object.freeze({ ataque: 5, vida: 20 })

export const ARMAS_INICIAIS = [
  { nome: 'Adaga', tipo: TIPO.ADAGA, ataque: 11 },
  { nome: 'Espada e Escudo', tipo: TIPO.ESCUDO, ataque: 12 },
  { nome: 'Espada Longa', tipo: TIPO.LONGA, ataque: 16 },
]

export const COLETE_INICIAL = { nome: 'Colete Básico', vida: 50 }

export const ARMAS_LOJA = [
  { nome: 'Adaga de Damasco', tipo: TIPO.ADAGA, ataque: 17, preco: 40 },
  { nome: 'Espada de Damasco e Escudo de Aço', tipo: TIPO.ESCUDO, ataque: 18, preco: 45 },
  { nome: 'Espada Extremamente Longa', tipo: TIPO.LONGA, ataque: 24, preco: 50 },
  { nome: 'Adaga Draconiana', tipo: TIPO.ADAGA, ataque: 31, preco: 130 },
  { nome: 'Espada de Titânio e Escudo Absorvedor', tipo: TIPO.ESCUDO, ataque: 30, preco: 120 },
  { nome: 'Espada Longa Flamejante', tipo: TIPO.LONGA, ataque: 40, preco: 145 },
]

export const COLETES_LOJA = [
  { nome: 'Colete Tático', vida: 80, preco: 40 },
  { nome: 'Colete Mágico', vida: 120, preco: 90 },
  { nome: 'Pele de Dragão', vida: 170, preco: 150 },
  { nome: 'Traje Mágico', vida: 270, preco: 280 },
]

// genero: 'm' ou 'f', para escrever "o Goblin" / "a Fada"
export const BIOMAS = [
  { nome: 'Pântano', de: 'do Pântano' },
  { nome: 'Bosque', de: 'do Bosque' },
  { nome: 'Caverna', de: 'da Caverna' },
  { nome: 'Gelo', de: 'de Gelo' },
  { nome: 'Deserto', de: 'do Deserto' },
  { nome: 'Vulcão', de: 'do Vulcão' },
]

export const MONSTROS = [
  { nome: 'Goblin', genero: 'm' },
  { nome: 'Kobold', genero: 'm' },
  { nome: 'Golem', genero: 'm' },
  { nome: 'Elfo', genero: 'm' },
  { nome: 'Orc', genero: 'm' },
  { nome: 'Esqueleto', genero: 'm' },
  { nome: 'Aranha', genero: 'f' },
  { nome: 'Gosma', genero: 'f' },
]

export const CHEFES = [
  { nome: 'Troll', genero: 'm' },
  { nome: 'Fada', genero: 'f' },
  { nome: 'Quimera', genero: 'f' },
  { nome: 'Elemental', genero: 'm' },
  { nome: 'Hidra', genero: 'f' },
  { nome: 'Minotauro', genero: 'm' },
]

// Fórmulas que dependem do nível (n) da Dungeon. O simulador é nível 0.
export const DUNGEON = Object.freeze({
  // tamanho do mapa e quantas salas tentar cavar
  mapa: (n) => ({ largura: 32 + 3 * n, altura: 20 + 2 * n, salas: 5 + n }),
  raioVisao: 7,
  monstros: (n) => 2 + n,
  baus: (n) => 3 + Math.floor(n / 2),
  armadilhas: (n) => 2 + n,
  danoArmadilha: (n) => 5 + 3 * n,
  chancePerceberArmadilha: 0.25, // por turno, para armadilhas a até 2 casas
  monstro: (n) => ({ vida: 18 * n + 10, ataque: 5 * n + 5 }),
  chefe: (n) => ({ vida: 50 * n + 30, ataque: 9 * n + 8 }),
  bau: (n) => ({ moedas: [5, 15 + 5 * n], pocoes: [1, 2] }),
  recompensa: (n) => [40 + 10 * n, 60 + 15 * n],
})

export const SEMANA = ['Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira']
