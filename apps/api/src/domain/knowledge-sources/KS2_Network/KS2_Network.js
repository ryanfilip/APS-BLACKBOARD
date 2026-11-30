import { KnowledgeSource } from '../KnowledgeSource.js';
import { applyAnalysis, collectKeywords, planAnalysis } from '../shared/keywordAnalysis.js';

/**
 * Cada regra: a hipótese gerada, as palavras-chave que apontam para ela e (opcional) as
 * frases que a refutam. Toda palavra-chave deve aparecer em pelo menos uma regra.
 */
/** Frases que indicam que a conectividade está boa e, portanto, refutam falhas de rede. */
const NETWORK_WORKING_PHRASES = Object.freeze([
  'internet esta funcionando',
  'internet funciona normalmente',
  'internet funcionando normalmente',
  'internet esta normal',
  'internet esta ok',
  'wi-fi esta funcionando',
  'conexao esta estavel',
  'conexao estavel',
]);

const HYPOTHESIS_RULES = Object.freeze([
  {
    description: 'Problema de resolução de DNS',
    keywords: ['dns', 'site não abre', 'lento para abrir'],
  },
  {
    description: 'Perda de pacotes na rede',
    keywords: ['internet', 'wi-fi', 'conexão', 'lento para abrir'],
    refutedBy: NETWORK_WORKING_PHRASES,
  },
  {
    description: 'Falha na placa de rede ou driver',
    keywords: ['internet', 'wi-fi', 'cabo', 'conexão', 'offline'],
    refutedBy: NETWORK_WORKING_PHRASES,
  },
]);

/**
 * Variações aceitas para cada palavra-chave (flexões, sinônimos, grafias alternativas).
 * Plural simples (-s/-es), acentos, maiúsculas e hífen opcional já são tratados pela análise.
 */
const KEYWORD_VARIANTS = Object.freeze({
  internet: ['rede'],
  'wi-fi': ['wireless'],
  conexão: ['desconectou', 'desconectando', 'desconecta', 'desconectado'],
  cabo: ['ethernet'],
  'lento para abrir': [
    'lenta para abrir',
    'demora para abrir',
    'demora a abrir',
    'demorando para abrir',
    'demorou para abrir',
  ],
  'site não abre': [
    'site não abriu',
    'site não carrega',
    'site não carregou',
    'sites não abrem',
    'página não abre',
    'página não carrega',
    'não consigo abrir o site',
  ],
  offline: ['off-line'],
});

/** Especialista em rede: DNS, conectividade e placa de rede. */
export class KS2_Network extends KnowledgeSource {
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
