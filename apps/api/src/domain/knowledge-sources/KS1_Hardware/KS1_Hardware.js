import { KnowledgeSource } from '../KnowledgeSource.js';
import { applyAnalysis, collectKeywords, planAnalysis } from '../shared/keywordAnalysis.js';

/**
 * Cada regra: a hipótese gerada, as palavras-chave que apontam para ela e (opcional) as
 * frases que a refutam. Toda palavra-chave deve aparecer em pelo menos uma regra.
 */
const HYPOTHESIS_RULES = Object.freeze([
  {
    description: 'Possível falha ou sobrecarga na memória RAM',
    keywords: ['lento', 'travando', 'memória', 'ram'],
    refutedBy: ['memoria esta normal', 'memoria esta ok', 'memoria esta boa'],
  },
  {
    description: 'Disco rígido com setores defeituosos',
    keywords: ['lento', 'travando', 'disco', 'barulho'],
    refutedBy: ['disco esta normal', 'disco esta ok', 'disco esta bom'],
  },
  {
    description: 'Superaquecimento do processador',
    keywords: ['travando', 'aquecendo', 'barulho', 'desliga'],
    refutedBy: ['nao esta aquecendo', 'nao aquece', 'nao esquenta', 'temperatura normal', 'sem aquecimento'],
  },
]);

/**
 * Variações aceitas para cada palavra-chave (flexões, sinônimos, grafias alternativas).
 * Plural simples (-s/-es), acentos, maiúsculas e hífen opcional já são tratados pela análise.
 */
const KEYWORD_VARIANTS = Object.freeze({
  lento: ['lenta', 'lentidão', 'devagar'],
  travando: [
    'travou',
    'travar',
    'trava',
    'travei',
    'travam',
    'travaram',
    'travado',
    'travada',
    'travamento',
    'congelou',
    'congelando',
    'congelado',
  ],
  disco: ['hd', 'ssd'],
  barulho: ['ruído', 'barulhento'],
  aquecendo: [
    'aquece',
    'aqueceu',
    'aquecer',
    'aquecimento',
    'aquecido',
    'esquentando',
    'esquentou',
    'esquenta',
    'superaquecendo',
    'superaqueceu',
    'superaquecimento',
  ],
  desliga: ['desligou', 'desligando', 'desligam', 'desligaram'],
});

/** Especialista em hardware: memória, disco e temperatura. */
export class KS1_Hardware extends KnowledgeSource {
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
