// Gerador de números aleatórios.
// Sem semente usa Math.random; com semente é reproduzível (útil nos testes).

function mulberry32(semente) {
  let a = semente >>> 0
  return function () {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function criarAleatorio(semente) {
  const proximo = semente === undefined ? Math.random : mulberry32(semente)

  return {
    proximo,
    // inteiro entre min e max, incluindo os dois
    inteiro(min, max) {
      return Math.floor(proximo() * (max - min + 1)) + min
    },
    // true com probabilidade p (0 a 1)
    chance(p) {
      return proximo() < p
    },
    escolher(lista) {
      return lista[Math.floor(proximo() * lista.length)]
    },
    // multiplicador entre min e max, ex.: 0.9 a 1.1
    variacao(min, max) {
      return min + proximo() * (max - min)
    },
  }
}
