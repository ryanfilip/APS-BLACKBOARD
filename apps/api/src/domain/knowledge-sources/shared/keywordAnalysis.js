import { Blackboard } from '../../blackboard/Blackboard.js';
import { Evidence } from '../../entities/Evidence.js';
import { Hypothesis } from '../../entities/Hypothesis.js';
import { ValidationError } from '../../errors/DomainErrors.js';

/**
 * Análise de palavras-chave compartilhada pelas Knowledge Sources.
 *
 * Cada KS declara regras no formato:
 *   { description, keywords: [...], refutedBy?: [...] }
 *
 * - A hipótese `description` é gerada quando alguma das `keywords` aparece no texto do
 *   incidente (campos description e equipment).
 * - Cada keyword pode ter `variants` (flexões, sinônimos e grafias alternativas, informadas
 *   à parte no formato { [keyword]: [variações] }). Achar uma variação conta como achar a keyword.
 * - Se alguma frase de `refutedBy` aparecer no texto, a KS escreve uma evidência REFUTES
 *   para a hipótese e a confiança dela cai.
 *
 * Funções puras, sem dependência de frameworks.
 */

// ---------------------------------------------------------------------------
// Confiança (0 a 100)
// ---------------------------------------------------------------------------

/** Confiança de partida de toda hipótese gerada por palavra-chave. */
export const BASE_CONFIDENCE = 40;
/** Cada palavra-chave encontrada na descrição do relato soma este valor. */
export const DESCRIPTION_MATCH_BONUS = 15;
/** O equipamento é um campo estruturado e mais objetivo: pesa mais que o texto livre. */
export const EQUIPMENT_MATCH_BONUS = 20;
/** Cada frase que refuta a hipótese subtrai este valor. */
export const REFUTATION_PENALTY = 30;

export const MIN_CONFIDENCE = 0;
/** Uma regra automática nunca chega a 100%: só a revisão humana confirma de fato. */
export const MAX_CONFIDENCE = 95;

// ---------------------------------------------------------------------------
// Normalização e casamento de palavras
// ---------------------------------------------------------------------------

/** Minúsculas, sem acentos e com espaços normalizados ("Memória" e "memoria" são iguais). */
export function normalizeText(text) {
  return String(text ?? '')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const patternCache = new Map();

/**
 * Monta o padrão de uma palavra-chave (já normalizada):
 * - palavra inteira ("ram" não casa com "programa");
 * - plural simples -s/-es ("erros", "apps");
 * - hífen opcional dentro da palavra ("wi-fi", "wifi" e "wi fi" são equivalentes);
 * - em várias palavras, o separador pode ser espaço ou hífen;
 * - terminação -ão aceita o plural -ões/-ães ("permissão" casa com "permissões").
 */
function patternFor(normalizedKey) {
  let pattern = patternCache.get(normalizedKey);
  if (pattern) return pattern;

  const words = normalizedKey.split(' ').map((word) => word.split('-').map(escapeRegExp).join('[\\s-]?'));
  const last = words.length - 1;
  words[last] = words[last].replace(/ao$/, '(?:ao|oes|aes)');

  pattern = new RegExp(`(?<![\\p{L}\\p{N}])${words.join('[\\s-]+')}(?:es|s)?(?![\\p{L}\\p{N}])`, 'u');
  patternCache.set(normalizedKey, pattern);
  return pattern;
}

/** O termo (palavra-chave, variação ou frase) aparece como palavra inteira no texto normalizado? */
export function containsKeyword(normalizedText, keyword) {
  const key = normalizeText(keyword);
  if (key === '') return false;
  return patternFor(key).test(normalizedText);
}

/** Texto analisado: description + equipment do incidente, normalizado. */
export function getIncidentText(blackboard) {
  const { description, equipment } = getIncidentFields(blackboard);
  return `${description} ${equipment}`.trim();
}

/** Campos analisados do incidente (description e equipment), cada um normalizado. */
export function getIncidentFields(blackboard) {
  if (!(blackboard instanceof Blackboard)) {
    throw new ValidationError('É necessário um Blackboard válido para a análise');
  }
  const { description, equipment } = blackboard.incident;
  return { description: normalizeText(description), equipment: normalizeText(equipment) };
}

/** A palavra-chave ou alguma de suas variações aparece no texto? */
function containsKeywordOrVariant(normalizedText, keyword, variants) {
  return [keyword, ...(variants[keyword] ?? [])].some((term) => containsKeyword(normalizedText, term));
}

/** Palavras-chave (na grafia original) que aparecem no texto, contando suas variações. */
export function findMatchedKeywords(normalizedText, keywords, variants = {}) {
  return keywords.filter((keyword) => containsKeywordOrVariant(normalizedText, keyword, variants));
}

/**
 * Para cada palavra-chave encontrada, informa onde ela apareceu:
 * [{ keyword, inDescription, inEquipment }]. Ordem das `keywords` preservada.
 */
export function findKeywordMatches(fields, keywords, variants = {}) {
  return keywords.flatMap((keyword) => {
    const inDescription = containsKeywordOrVariant(fields.description, keyword, variants);
    const inEquipment = containsKeywordOrVariant(fields.equipment, keyword, variants);
    return inDescription || inEquipment ? [{ keyword, inDescription, inEquipment }] : [];
  });
}

/** Frases de refutação (grafia original) presentes no texto. */
export function findRefutations(normalizedText, phrases = []) {
  return phrases.filter((phrase) => containsKeyword(normalizedText, phrase));
}

/** União, sem repetição, das palavras-chave de todas as regras. */
export function collectKeywords(rules) {
  return [...new Set(rules.flatMap((rule) => rule.keywords))];
}

/**
 * Confiança de uma hipótese:
 *   40 (base) + 15 por palavra na descrição + 20 por palavra no equipamento
 *   − 30 por frase que a refute, limitada a [0, 95].
 * Uma palavra que aparece nos dois campos soma os dois bônus.
 */
export function calculateConfidence(matches, refutationCount = 0) {
  const bonus = matches.reduce(
    (sum, match) =>
      sum + (match.inDescription ? DESCRIPTION_MATCH_BONUS : 0) + (match.inEquipment ? EQUIPMENT_MATCH_BONUS : 0),
    0,
  );
  const raw = BASE_CONFIDENCE + bonus - refutationCount * REFUTATION_PENALTY;
  return Math.min(MAX_CONFIDENCE, Math.max(MIN_CONFIDENCE, raw));
}

// ---------------------------------------------------------------------------
// Plano e aplicação
// ---------------------------------------------------------------------------

/**
 * Decide o que a KS geraria agora: regras com alguma palavra-chave presente no texto
 * cuja hipótese ainda não esteja no Blackboard. Não altera o Blackboard.
 * `variants` é opcional: { [keyword]: ['variação', ...] }.
 */
export function planAnalysis(blackboard, rules, variants = {}) {
  const fields = getIncidentFields(blackboard);
  const fullText = `${fields.description} ${fields.equipment}`;

  return rules.flatMap((rule) => {
    const matches = findKeywordMatches(fields, rule.keywords, variants);
    if (matches.length === 0 || blackboard.hasHypothesis(rule.description)) {
      return [];
    }
    return [
      {
        description: rule.description,
        matches,
        matchedKeywords: matches.map((match) => match.keyword),
        refutations: findRefutations(fullText, rule.refutedBy),
      },
    ];
  });
}

/**
 * Escreve no Blackboard as hipóteses do plano, com uma evidência SUPPORTS por sintoma
 * encontrado (e por palavra encontrada no equipamento) e uma REFUTES por frase refutadora.
 */
export function applyAnalysis(blackboard, plan, source) {
  for (const { description, matches, refutations } of plan) {
    const hypothesis = new Hypothesis({
      description,
      source,
      confidence: calculateConfidence(matches, refutations.length),
    });

    if (!blackboard.addHypothesis(hypothesis)) continue;

    const supports = (evidenceDescription) =>
      blackboard.addEvidence(
        new Evidence({ description: evidenceDescription, supports: hypothesis.id, polarity: 'SUPPORTS', source }),
      );

    for (const { keyword, inDescription, inEquipment } of matches) {
      if (inDescription) supports(`Sintoma '${keyword}' relatado`);
      if (inEquipment) supports(`Equipamento indica '${keyword}'`);
    }

    for (const phrase of refutations) {
      blackboard.addEvidence(
        new Evidence({
          description: `Relato contradiz a hipótese: '${phrase}'`,
          supports: hypothesis.id,
          polarity: 'REFUTES',
          source,
        }),
      );
    }
  }
}
