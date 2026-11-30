import { describe, expect, it } from 'vitest';
import { Blackboard } from '../../../blackboard/Blackboard.js';
import { ValidationError } from '../../../errors/DomainErrors.js';
import {
  BASE_CONFIDENCE,
  MAX_CONFIDENCE,
  MIN_CONFIDENCE,
  applyAnalysis,
  calculateConfidence,
  collectKeywords,
  containsKeyword,
  findKeywordMatches,
  findMatchedKeywords,
  findRefutations,
  getIncidentFields,
  getIncidentText,
  normalizeText,
  planAnalysis,
} from '../keywordAnalysis.js';

describe('normalizeText', () => {
  it('converte para minúsculas, remove acentos e normaliza espaços', () => {
    expect(normalizeText('  Memória   RAM  Lentidão ')).toBe('memoria ram lentidao');
  });

  it('aceita valores vazios', () => {
    expect(normalizeText(undefined)).toBe('');
    expect(normalizeText(null)).toBe('');
  });
});

describe('containsKeyword', () => {
  const text = normalizeText('O programa trava; vários erros e pop-up no navegador. Site não abre!');

  it('encontra palavras inteiras, com plural simples', () => {
    expect(containsKeyword(text, 'erro')).toBe(true);
    expect(containsKeyword(text, 'navegador')).toBe(true);
    expect(containsKeyword(text, 'programa')).toBe(true);
  });

  it('não encontra a palavra dentro de outra', () => {
    expect(containsKeyword(text, 'ram')).toBe(false);
    expect(containsKeyword(text, 'rogram')).toBe(false);
    expect(containsKeyword(normalizeText('ramos e rampas'), 'ram')).toBe(false);
  });

  it('funciona com hífen e com várias palavras', () => {
    expect(containsKeyword(text, 'pop-up')).toBe(true);
    expect(containsKeyword(text, 'site não abre')).toBe(true);
    expect(containsKeyword(text, 'site abre')).toBe(false);
  });

  it('ignora maiúsculas e acentos na palavra-chave', () => {
    expect(containsKeyword(normalizeText('O SITE NÃO ABRE'), 'site nao abre')).toBe(true);
    expect(containsKeyword(normalizeText('o site nao abre'), 'Site Não Abre')).toBe(true);
    expect(containsKeyword(normalizeText('NAO ABRE O SITE'), 'Site Não Abre')).toBe(false);
  });
});

describe('getIncidentText', () => {
  it('usa description e equipment (não o título) e exige um Blackboard', () => {
    const bb = new Blackboard({ title: 'TÍTULO', description: 'Descrição Aqui', equipment: 'Equipamento X' });

    expect(getIncidentText(bb)).toBe('descricao aqui equipamento x');
    expect(() => getIncidentText({ incident: {} })).toThrow(ValidationError);
  });
});

describe('containsKeyword (variações em português)', () => {
  it.each([
    ['wifi', 'wi-fi'],
    ['wi fi', 'wi-fi'],
    ['popup', 'pop-up'],
    ['pop up', 'pop-up'],
    ['pop-ups', 'pop-up'],
    ['permissões', 'permissão'],
    ['atualizações', 'atualização'],
    ['conexoes', 'conexão'],
    ['lentidões', 'lentidão'],
    ['sites nao abrem', 'sites não abrem'],
    ['off line', 'off-line'],
  ])("'%s' casa com '%s'", (text, keyword) => {
    expect(containsKeyword(normalizeText(text), keyword)).toBe(true);
  });

  it('continua exigindo palavra inteira', () => {
    expect(containsKeyword(normalizeText('wifiqualquercoisa'), 'wi-fi')).toBe(false);
    expect(containsKeyword(normalizeText('programa'), 'ram')).toBe(false);
    expect(containsKeyword(normalizeText('permissionario'), 'permissão')).toBe(false);
  });

  it('em várias palavras, o separador precisa existir', () => {
    expect(containsKeyword(normalizeText('sitenaoabre'), 'site não abre')).toBe(false);
    expect(containsKeyword(normalizeText('site-nao-abre'), 'site não abre')).toBe(true);
  });
});

describe('findMatchedKeywords / findKeywordMatches (variantes)', () => {
  const variants = { lento: ['lenta', 'lentidão'], travando: ['travou'] };

  it('uma variação conta como a palavra-chave canônica', () => {
    const text = normalizeText('As máquinas ficaram lentas e uma travou');

    expect(findMatchedKeywords(text, ['lento', 'travando', 'ram'], variants)).toEqual(['lento', 'travando']);
    expect(findMatchedKeywords(text, ['lento', 'travando', 'ram'])).toEqual([]);
  });

  it('informa se a palavra apareceu na descrição, no equipamento ou nos dois', () => {
    const fields = { description: normalizeText('Está lento'), equipment: normalizeText('Notebook lento e com disco') };

    expect(findKeywordMatches(fields, ['lento', 'disco', 'ram'], variants)).toEqual([
      { keyword: 'lento', inDescription: true, inEquipment: true },
      { keyword: 'disco', inDescription: false, inEquipment: true },
    ]);
  });
});

describe('findRefutations', () => {
  it('devolve as frases refutadoras presentes (na grafia original)', () => {
    const text = normalizeText('A internet está funcionando normalmente');

    expect(findRefutations(text, ['internet esta funcionando', 'wi-fi esta funcionando'])).toEqual([
      'internet esta funcionando',
    ]);
    expect(findRefutations(text)).toEqual([]);
  });
});

describe('getIncidentFields', () => {
  it('separa description e equipment normalizados e exige um Blackboard', () => {
    const bb = new Blackboard({ title: 'T', description: 'Descrição  Aqui', equipment: 'Equipamento X' });

    expect(getIncidentFields(bb)).toEqual({ description: 'descricao aqui', equipment: 'equipamento x' });
    expect(() => getIncidentFields({})).toThrow(ValidationError);
  });
});

describe('calculateConfidence', () => {
  const inDescription = { keyword: 'a', inDescription: true, inEquipment: false };
  const inEquipment = { keyword: 'b', inDescription: false, inEquipment: true };
  const inBoth = { keyword: 'c', inDescription: true, inEquipment: true };

  it('começa em 40 e soma 15 por palavra na descrição', () => {
    expect(BASE_CONFIDENCE).toBe(40);
    expect(calculateConfidence([inDescription])).toBe(55);
    expect(calculateConfidence([inDescription, inDescription])).toBe(70);
  });

  it('palavra no equipamento soma 20; nos dois campos, soma os dois bônus', () => {
    expect(calculateConfidence([inEquipment])).toBe(60);
    expect(calculateConfidence([inBoth])).toBe(75);
  });

  it('cada refutação subtrai 30', () => {
    expect(calculateConfidence([inDescription], 1)).toBe(25);
    expect(calculateConfidence([inDescription], 2)).toBe(MIN_CONFIDENCE);
  });

  it('fica sempre entre 0 e 95 (dentro do limite de 0 a 100 da hipótese)', () => {
    expect(calculateConfidence([inBoth, inBoth, inBoth, inBoth])).toBe(MAX_CONFIDENCE);
    expect(calculateConfidence([], 5)).toBe(MIN_CONFIDENCE);
    expect(MAX_CONFIDENCE).toBeLessThanOrEqual(100);
  });
});

describe('planAnalysis / applyAnalysis', () => {
  const rules = [
    { description: 'Hipótese A', keywords: ['alfa', 'beta'], refutedBy: ['alfa esta ok'] },
    { description: 'Hipótese B', keywords: ['gama'] },
  ];
  const variants = { gama: ['gamma'] };
  const make = (description, equipment = 'Equipamento comum') => new Blackboard({ title: 'T', description, equipment });

  it('o plano traz as palavras achadas, onde apareceram e as refutações', () => {
    const plan = planAnalysis(make('O alfa esta ok e o gamma tambem falha'), rules, variants);

    expect(plan.map((entry) => entry.description)).toEqual(['Hipótese A', 'Hipótese B']);
    expect(plan[0].matchedKeywords).toEqual(['alfa']);
    expect(plan[0].refutations).toEqual(['alfa esta ok']);
    expect(plan[1].matchedKeywords).toEqual(['gama']);
  });

  it('não planeja hipóteses que já estão no quadro', () => {
    const bb = make('alfa e gama');
    applyAnalysis(bb, planAnalysis(bb, rules, variants), 'KS_TESTE');

    expect(planAnalysis(bb, rules, variants)).toEqual([]);
  });

  it('escreve SUPPORTS por sintoma, SUPPORTS para o equipamento e REFUTES para cada refutação', () => {
    const bb = make('O alfa esta ok', 'Servidor alfa');
    applyAnalysis(bb, planAnalysis(bb, rules, variants), 'KS_TESTE');

    const [hypothesis] = bb.hypotheses;
    expect(hypothesis.confidence).toBe(40 + 15 + 20 - 30);
    expect(bb.getEvidencesFor(hypothesis.id, 'SUPPORTS').map((e) => e.description)).toEqual([
      "Sintoma 'alfa' relatado",
      "Equipamento indica 'alfa'",
    ]);
    expect(bb.getEvidencesFor(hypothesis.id, 'REFUTES').map((e) => e.description)).toEqual([
      "Relato contradiz a hipótese: 'alfa esta ok'",
    ]);
  });

  it('o resultado continua serializável e com confiança válida', () => {
    const bb = make('alfa esta ok');
    applyAnalysis(bb, planAnalysis(bb, rules), 'KS_TESTE');
    const state = bb.getState();

    expect(JSON.parse(JSON.stringify(state))).toEqual(state);
    expect(state.hypotheses.every((h) => h.confidence >= 0 && h.confidence <= 100)).toBe(true);
  });
});

describe('collectKeywords', () => {
  it('une as palavras-chave das regras sem repetir', () => {
    expect(collectKeywords([{ keywords: ['a', 'b'] }, { keywords: ['b', 'c'] }])).toEqual(['a', 'b', 'c']);
  });
});
