import { KnowledgeSource } from '../KnowledgeSource.js';
import { applyAnalysis, collectKeywords, planAnalysis } from '../shared/keywordAnalysis.js';

/**
 * Cada regra: a hipótese gerada, as palavras-chave que apontam para ela e (opcional) as
 * frases que a refutam. Toda palavra-chave deve aparecer em pelo menos uma regra.
 */
const HYPOTHESIS_RULES = Object.freeze([
  {
    description: 'Possível infecção por malware',
    keywords: ['vírus', 'ransomware', 'pop-up', 'lentidão extrema', 'bloqueado'],
    refutedBy: ['sem virus', 'nenhum virus', 'antivirus nao encontrou', 'varredura limpa'],
  },
  {
    description: 'Política de permissões restritiva',
    keywords: ['permissão', 'acesso negado', 'bloqueado'],
  },
  {
    description: 'Firewall bloqueando serviço',
    keywords: ['acesso negado', 'bloqueado'],
  },
]);

/**
 * Variações aceitas para cada palavra-chave (flexões, sinônimos, grafias alternativas).
 * Plural simples (-s/-es), acentos, maiúsculas e hífen opcional já são tratados pela análise.
 */
const KEYWORD_VARIANTS = Object.freeze({
  vírus: ['malware', 'trojan', 'infectado', 'infectou', 'infecção'],
  ransomware: ['criptografado', 'resgate'],
  'pop-up': ['janela suspeita'],
  'lentidão extrema': ['extremamente lento', 'extremamente lenta'],
  bloqueado: ['bloqueada', 'bloqueou', 'bloqueando', 'bloqueio', 'bloquearam', 'bloqueiam'],
  permissão: ['autorização', 'não autorizado'],
  'acesso negado': ['access denied', 'acesso recusado'],
});

/** Especialista em segurança: malware, permissões e firewall. */
export class KS5_Security extends KnowledgeSource {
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
