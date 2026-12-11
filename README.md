# ranDungeon Web

RPG de turnos para o navegador. Remake do [ranDungeon de terminal](https://github.com/salanmato/italents-backend-uni4).

Você é candidato(a) a uma vaga na **DGClean**, a empresa que limpa Dungeons. Passe no Simulador,
sobreviva a uma semana inteira de Dungeons aleatórias e seja contratado(a). Os personagens do
original continuam aqui: Bob, Robson (loja), Chuck (enfermaria) e Jorge (academia).

## Como jogar

Precisa do [Node.js](https://nodejs.org) 20 ou mais novo. Não há dependências para instalar.

```bash
npm start
```

Depois abra http://localhost:8080. O jogo é só HTML, CSS e JavaScript, então também funciona em
qualquer servidor estático (GitHub Pages, por exemplo). Ele não abre direto do disco
(`file://`) porque usa módulos ES.

Atalhos: **Enter** continua os diálogos e as teclas **1–9** escolhem as opções.

## O que mudou em relação ao original

**Jogo**
- Roda no navegador, com ficha do personagem sempre visível e barras de vida.
- Semana completa: Simulador e mais 5 Dungeons (segunda a sexta), com dificuldade crescente.
- **Intenção dos monstros:** antes de cada turno você vê se o monstro vai atacar, se defender ou
  (chefes) preparar um golpe pesado. Defender reduz o dano a 25% e contra-ataca.
- Cada arma tem uma habilidade de verdade: Adaga (golpe duplo), Espada e Escudo (menos dano),
  Espada Longa (crítico).
- O jogo salva sozinho no começo de cada dia (localStorage).

**Bugs do original corrigidos**
- Poções da loja cobravam 1 moeda em vez de 10.
- O herói continuava "explorando" as áreas seguintes depois de nocauteado.
- A enfermaria não avisava quando faltavam moedas.
- Era possível gastar poção com a vida cheia.
- Os itens comprados eram o mesmo objeto da loja (alterar um alterava o outro).
- A vida podia ficar negativa e a ficha mostrava a vida máxima sem o colete.

**Código**
- Regras separadas da interface. `src/combate.js`, `src/servicos.js` e `src/dungeon.js` são
  funções puras e por isso têm testes.
- Todos os números do jogo ficam em `src/dados.js`.
- As cenas usam `await`, então o roteiro se lê de cima para baixo como o `index.js` original.

## Estrutura

```
index.html, style.css      página e visual
server.js                  servidor estático sem dependências
src/
  dados.js                 tabelas: armas, coletes, monstros, preços, fórmulas
  aleatorio.js             números aleatórios (com semente opcional, para testes)
  entidades.js             Personagem, Heroi, Monstro
  combate.js               regras de um turno de combate
  dungeon.js               geração das Dungeons
  servicos.js              loja, enfermaria e academia
  save.js                  salvar/carregar
  ui.js                    interface (substitui o prompt-sync)
  jogo.js                  roteiro principal
  cenas/                   história, base e exploração
tests/                     testes (node --test)
scripts/simular.js         simulador de balanceamento
```

## Testes e balanceamento

```bash
npm test
```

```bash
node scripts/simular.js
```

O simulador coloca um bot para jogar milhares de semanas com cada arma inicial e mostra a taxa de
vitória e em que dia ele cai. Rode de novo sempre que mexer em `src/dados.js`.
