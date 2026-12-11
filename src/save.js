// Salva o progresso no navegador (localStorage), no começo de cada dia.
import { Heroi } from './entidades.js'

const CHAVE = 'randungeon:save'
const CHAVE_TUTORIAL = 'randungeon:tutorialVisto'
const VERSAO = 1

export function salvar(heroi, dia) {
  localStorage.setItem(CHAVE, JSON.stringify({ versao: VERSAO, dia, heroi }))
}

export function carregar() {
  try {
    const dados = JSON.parse(localStorage.getItem(CHAVE))
    if (!dados || dados.versao !== VERSAO) return null
    return { dia: dados.dia, heroi: Heroi.fromJSON(dados.heroi) }
  } catch {
    return null
  }
}

export function apagarSave() {
  localStorage.removeItem(CHAVE)
}

export const tutorialVisto = () => localStorage.getItem(CHAVE_TUTORIAL) === '1'
export const marcarTutorialVisto = () => localStorage.setItem(CHAVE_TUTORIAL, '1')
