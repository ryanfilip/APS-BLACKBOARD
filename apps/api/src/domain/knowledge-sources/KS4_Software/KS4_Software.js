import { KnowledgeSource } from '../KnowledgeSource.js';
import { applyAnalysis, collectKeywords, planAnalysis } from '../shared/keywordAnalysis.js';

/**
 * Cada regra: a hipótese gerada, as palavras-chave que apontam para ela e (opcional) as
 * frases que a refutam. Toda palavra-chave deve aparecer em pelo menos uma regra.
 */
const HYPOTHESIS_RULES = Object.freeze([
  {
    description: 'Conflito entre aplicativos',
    keywords: ['programa', 'app', 'instalação', 'fechando', 'crash', 'navegador'],
  },
  {
    description: 'Software desatualizado ou corrompido',
    keywords: ['programa', 'app', 'instalação', 'erro', 'fechando', 'crash', 'word', 'excel', 'navegador'],
    refutedBy: ['sem erro', 'nenhum erro', 'nao da erro'],
  },
]);

/**
 * Variações aceitas para cada palavra-chave (flexões, sinônimos, grafias alternativas).
 * Plural simples (-s/-es), acentos, maiúsculas e hífen opcional já são tratados pela análise.
 */
const KEYWORD_VARIANTS = Object.freeze({
  programa: ['software'],
  instalação: ['instalar', 'instalando', 'instalou', 'instalado', 'instalei'],
  erro: ['bug', 'bugou', 'bugado'],
  fechando: ['fechou', 'fecha', 'fecham', 'fecharam'],
  crash: ['crashou', 'crashando', 'crashar'],
  word: ['office'],
  excel: ['planilha'],
  navegador: ['browser', 'chrome', 'firefox'],
});

/** Especialista em software de aplicação: programas, instalações e falhas de execução. */
export class KS4_Software extends KnowledgeSource {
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
