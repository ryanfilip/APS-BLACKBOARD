import { KnowledgeSource } from '../KnowledgeSource.js';
import { applyAnalysis, collectKeywords, planAnalysis } from '../shared/keywordAnalysis.js';

/**
 * Cada regra: a hipótese gerada, as palavras-chave que apontam para ela e (opcional) as
 * frases que a refutam. Toda palavra-chave deve aparecer em pelo menos uma regra.
 */
const HYPOTHESIS_RULES = Object.freeze([
  {
    description: 'Conflito de arquivos do sistema',
    keywords: ['tela azul', 'boot', 'reiniciando', 'windows', 'linux', 'sistema'],
  },
  {
    description: 'Atualização do SO corrompida',
    keywords: ['boot', 'reiniciando', 'atualização', 'windows', 'linux'],
    refutedBy: ['sem atualizacao', 'nao atualizei', 'nao houve atualizacao', 'nenhuma atualizacao'],
  },
  {
    description: 'Driver desatualizado',
    keywords: ['tela azul', 'atualização', 'windows', 'linux', 'sistema'],
  },
]);

/**
 * Variações aceitas para cada palavra-chave (flexões, sinônimos, grafias alternativas).
 * Plural simples (-s/-es), acentos, maiúsculas e hífen opcional já são tratados pela análise.
 */
const KEYWORD_VARIANTS = Object.freeze({
  'tela azul': ['telas azuis', 'bsod'],
  boot: ['bootando', 'inicializacao', 'nao inicia', 'nao inicializa'],
  reiniciando: ['reiniciou', 'reinicia', 'reiniciam', 'reiniciaram', 'reiniciar', 'reinicializando'],
  windows: ['win10', 'win11'],
  linux: ['ubuntu'],
  atualização: ['atualizar', 'atualizando', 'atualizou', 'atualizei', 'update'],
});

/** Especialista em sistema operacional: boot, atualizações e drivers. */
export class KS3_OperatingSystem extends KnowledgeSource {
  get keywords() {
    return collectKeywords(HYPOTHESIS_RULES);
  }

  /** Variações aceitas por palavra-chave: { [keyword]: [variações] }. */
  get keywordVariants() {
    return KEYWORD_VARIANTS;
  }

  canExecute(blackboard) {
    return planAnalysis(blackboard, HYPOTHESIS_RULES, KEYWORD_VARIANTS).length > 0;
  }

  execute(blackboard) {
    applyAnalysis(blackboard, planAnalysis(blackboard, HYPOTHESIS_RULES, KEYWORD_VARIANTS), this.name);
  }
}
