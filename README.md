# ranDungeon Web

Roguelike de turnos para o navegador, nascido do [ranDungeon de terminal](https://github.com/salanmato/italents-backend-uni4).

Você é candidato(a) a uma vaga na **DGClean**, a empresa que limpa Dungeons. Passe no Simulador,
sobreviva a uma semana inteira de Dungeons geradas aleatoriamente e seja contratado(a). Os
personagens do original continuam aqui: Bob, Robson (loja), Chuck (enfermaria) e Jorge (academia).

## Como jogar

Precisa do [Node.js](https://nodejs.org) 20 ou mais novo. Não há dependências para instalar.

```bash
node server.js
```

Depois abra http://localhost:8080 (ou `npm start`, se você tiver o npm). O jogo é só HTML, CSS e
JavaScript, então também funciona em qualquer servidor estático, como o GitHub Pages. Ele não abre
direto do disco (`file://`) porque usa módulos ES.

### Dentro da Dungeon

| Tecla | Ação |
| --- | --- |
| Setas ou WASD | andar; andar contra um monstro ataca ele |
| Espaço | defender (recebe só 25% do dano e contra-ataca) |
| P | beber poção |
| M | abrir a mochila |

No celular há um direcional na tela.

- **Visão:** você só vê o que está na sua linha de visão. Lugares já visitados ficam escurecidos no mapa.
- **Monstros** dormem até te verem e então te perseguem. Um monstro ao seu lado mostra o que vai
  fazer no próximo turno: **!** atacar, **◆** se defender, **!!** golpe pesado (só chefes).
- **$** baú (moedas e poções), **^** armadilha de espinhos (escondida até você pisar nela ou percebê-la),
  **>** saída, que só abre depois que o chefe cai.
- Entre uma Dungeon e outra você volta à base para comprar equipamento, se curar e treinar.
- O jogo salva sozinho no começo de cada dia (localStorage).

Cada arma tem uma habilidade: Adaga (chance de golpe duplo), Espada e Escudo (menos dano recebido)
e Espada Longa (chance de crítico).

## Bugs do original corrigidos

- Poções da loja cobravam 1 moeda em vez de 10.
- O herói continuava "explorando" depois de nocauteado.
- A enfermaria não avisava quando faltavam moedas.
- Era possível gastar poção com a vida cheia.
- Os itens comprados eram o mesmo objeto da loja (alterar um alterava o outro).
- A vida podia ficar negativa e a ficha mostrava a vida máxima sem o colete.

## Estrutura

```
index.html, style.css      página e visual
server.js                  servidor estático sem dependências
src/
  dados.js                 tabelas e fórmulas: armas, monstros, preços, tamanho dos mapas
  aleatorio.js             números aleatórios (com semente opcional, para testes)
  entidades.js             Personagem, Heroi, Monstro
  mapa.js                  geração de salas e corredores, caminhos (BFS)
  visao.js                 campo de visão
  combate.js               regras de ataque, defesa e intenção dos monstros
  motor.js                 um turno da exploração: ação do herói + vez dos monstros
  dungeon.js               monta a Dungeon: mapa, monstros, baús, armadilhas, chefe
  servicos.js              loja, enfermaria e academia
  save.js                  salvar/carregar
  desenho.js               desenha o mapa no canvas
  ui.js                    interface (substitui o prompt-sync)
  jogo.js                  roteiro principal
  cenas/                   história, base e exploração
tests/                     testes (node --test)
scripts/simular.js         simulador de balanceamento
```

Tudo o que é regra (`mapa`, `visao`, `combate`, `motor`, `dungeon`, `servicos`) é JavaScript puro,
sem DOM, por isso roda nos testes e no simulador. A interface só desenha o estado e pede comandos.
As cenas usam `await`, então o roteiro se lê de cima para baixo, como o `index.js` original.

## Testes e balanceamento

```bash
node --test
```

```bash
node scripts/simular.js
```

O simulador coloca um bot para explorar milhares de semanas com cada arma inicial e mostra a taxa
de vitória e em que dia ele cai. Hoje um bot cuidadoso vence cerca de 55% das semanas, e a sexta-feira
é o grande desafio. Rode de novo sempre que mexer em `src/dados.js`.
