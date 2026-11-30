import { describe, expect, it } from 'vitest';
import { makeBlackboard, describeKeywordKnowledgeSource } from '../../tests/ksTestHelpers.js';
import { KS2_Network } from '../KS2_Network.js';

describeKeywordKnowledgeSource({
  KsClass: KS2_Network,
  expectedName: 'KS2_Network',
  specKeywords: ['internet', 'wi-fi', 'cabo', 'conexão', 'dns', 'lento para abrir', 'site não abre', 'offline'],
  scenario: {
    description: 'Estou sem internet, o wi-fi conecta mas o site não abre',
    equipment: 'Notebook Lenovo',
    expected: [
      { description: 'Problema de resolução de DNS', confidence: 55, symptoms: ['site não abre'] },
      { description: 'Perda de pacotes na rede', confidence: 70, symptoms: ['internet', 'wi-fi'] },
      { description: 'Falha na placa de rede ou driver', confidence: 70, symptoms: ['internet', 'wi-fi'] },
    ],
  },
  refutationScenario: {
    description: 'A internet está funcionando, mas o site não abre',
    hypothesis: 'Perda de pacotes na rede',
    phrase: 'internet esta funcionando',
    confidence: 25,
  },
});

describe('KS2_Network (casos específicos)', () => {
  const ks = new KS2_Network();

  it('"dns" isolado gera apenas a hipótese de DNS', () => {
    const bb = makeBlackboard({ description: 'Acho que o dns está errado' });

    ks.execute(bb);

    expect(bb.hypotheses.map((h) => h.description)).toEqual(['Problema de resolução de DNS']);
  });

  it('expressões com várias palavras exigem a expressão completa', () => {
    const bb = makeBlackboard({ description: 'O site está bom, mas o processo é lento' });

    expect(ks.canExecute(bb)).toBe(false);
  });

  it.each(['wifi', 'Wi Fi', 'WIFI', 'wi-fi'])('"%s" é reconhecido como wi-fi', (spelling) => {
    const bb = makeBlackboard({ description: `O ${spelling} está instável` });

    expect(ks.canExecute(bb)).toBe(true);
    ks.execute(bb);

    expect(bb.evidences.map((e) => e.description)).toContain("Sintoma 'wi-fi' relatado");
  });

  it('"conexões" (plural em -ões) é reconhecido como conexão', () => {
    const bb = makeBlackboard({ description: 'As conexões estão falhando' });

    expect(ks.canExecute(bb)).toBe(true);
  });

  it('a refutação só atinge as hipóteses de conectividade: o DNS continua com a confiança cheia', () => {
    const bb = makeBlackboard({ description: 'A internet está funcionando, mas o site não abre' });

    ks.execute(bb);

    const byDescription = Object.fromEntries(bb.hypotheses.map((h) => [h.description, h]));
    expect(byDescription['Problema de resolução de DNS'].confidence).toBe(55);
    expect(byDescription['Falha na placa de rede ou driver'].confidence).toBe(25);
    expect(bb.getEvidencesFor(byDescription['Problema de resolução de DNS'].id, 'REFUTES')).toEqual([]);
  });

  it('"internet não funciona" NÃO refuta: é o próprio sintoma', () => {
    const bb = makeBlackboard({ description: 'A internet não está funcionando' });

    ks.execute(bb);

    expect(bb.evidences.every((e) => e.polarity === 'SUPPORTS')).toBe(true);
    expect(bb.hypotheses.find((h) => h.description === 'Perda de pacotes na rede').confidence).toBe(55);
  });
});
