import { describe, expect, it } from 'vitest';
import { makeBlackboard, describeKeywordKnowledgeSource } from '../../tests/ksTestHelpers.js';
import { KS4_Software } from '../KS4_Software.js';

describeKeywordKnowledgeSource({
  KsClass: KS4_Software,
  expectedName: 'KS4_Software',
  specKeywords: ['programa', 'app', 'instalação', 'erro', 'fechando', 'crash', 'word', 'excel', 'navegador'],
  scenario: {
    description: 'O Excel está fechando sozinho e dá erro ao abrir a planilha',
    equipment: 'Notebook HP',
    expected: [
      { description: 'Conflito entre aplicativos', confidence: 55, symptoms: ['fechando'] },
      {
        description: 'Software desatualizado ou corrompido',
        confidence: 85,
        symptoms: ['erro', 'fechando', 'excel'],
      },
    ],
  },
  refutationScenario: {
    description: 'O programa fecha e não mostra nenhum erro',
    hypothesis: 'Software desatualizado ou corrompido',
    phrase: 'nenhum erro',
    confidence: 55,
  },
});

describe('KS4_Software (casos específicos)', () => {
  const ks = new KS4_Software();

  it('aceita plural simples ("erros", "apps")', () => {
    const bb = makeBlackboard({ description: 'Vários erros nos apps depois da migração' });

    ks.execute(bb);

    const corrupted = bb.hypotheses.find((h) => h.description === 'Software desatualizado ou corrompido');
    expect(corrupted.confidence).toBe(70);
  });

  it('"app" não casa com "aplicativo" nem com "apple"', () => {
    const bb = makeBlackboard({ description: 'Meu aplicativo favorito é da apple' });

    expect(ks.canExecute(bb)).toBe(false);
  });

  it('reconhece "fechou" e "instalou"', () => {
    const bb = makeBlackboard({ description: 'O programa fechou logo depois que instalou a atualização' });

    ks.execute(bb);

    const evidences = bb.evidences.map((e) => e.description);
    expect(evidences).toEqual(expect.arrayContaining(["Sintoma 'fechando' relatado", "Sintoma 'instalação' relatado"]));
  });
});
