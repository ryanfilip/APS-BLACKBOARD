import { describe, expect, it } from 'vitest';
import { makeBlackboard, describeKeywordKnowledgeSource } from '../../tests/ksTestHelpers.js';
import { KS1_Hardware } from '../KS1_Hardware.js';

describeKeywordKnowledgeSource({
  KsClass: KS1_Hardware,
  expectedName: 'KS1_Hardware',
  specKeywords: ['lento', 'travando', 'memória', 'ram', 'disco', 'aquecendo', 'barulho', 'desliga'],
  scenario: {
    description: 'O computador está lento e travando, acho que é a memória RAM',
    equipment: 'Desktop Dell',
    expected: [
      {
        description: 'Possível falha ou sobrecarga na memória RAM',
        confidence: 95,
        symptoms: ['lento', 'travando', 'memória', 'ram'],
      },
      { description: 'Disco rígido com setores defeituosos', confidence: 70, symptoms: ['lento', 'travando'] },
      { description: 'Superaquecimento do processador', confidence: 55, symptoms: ['travando'] },
    ],
  },
  refutationScenario: {
    description: 'O notebook não está aquecendo',
    hypothesis: 'Superaquecimento do processador',
    phrase: 'nao esta aquecendo',
    confidence: 25,
  },
});

describe('KS1_Hardware (casos específicos)', () => {
  const ks = new KS1_Hardware();

  it('"ram" só vale como palavra inteira (não casa com "programa")', () => {
    const bb = makeBlackboard({ description: 'O programa de gravação abre normalmente' });

    expect(ks.canExecute(bb)).toBe(false);
  });

  it('barulho e aquecimento apontam para disco e superaquecimento, não para RAM', () => {
    const bb = makeBlackboard({ description: 'O notebook está aquecendo e fazendo barulho' });

    ks.execute(bb);

    expect(bb.hypotheses.map((h) => h.description).sort()).toEqual([
      'Disco rígido com setores defeituosos',
      'Superaquecimento do processador',
    ]);
  });

  it('reconhece flexões e plurais: "lentas", "travou", "desligou", "aquecimento"', () => {
    const bb = makeBlackboard({
      description: 'As máquinas ficaram lentas, uma travou e outra desligou por aquecimento',
    });

    ks.execute(bb);

    const evidences = bb.evidences.map((e) => e.description);
    expect(evidences).toEqual(
      expect.arrayContaining([
        "Sintoma 'lento' relatado",
        "Sintoma 'travando' relatado",
        "Sintoma 'desliga' relatado",
        "Sintoma 'aquecendo' relatado",
      ]),
    );
  });

  it('palavra-chave no equipamento pesa mais (+20) que na descrição (+15)', () => {
    const inDescription = makeBlackboard({ description: 'O notebook está lento', equipment: 'Notebook Dell' });
    const inEquipment = makeBlackboard({ description: 'Preciso de ajuda com o aparelho', equipment: 'Notebook lento' });

    ks.execute(inDescription);
    ks.execute(inEquipment);

    const ram = (bb) => bb.hypotheses.find((h) => h.description === 'Possível falha ou sobrecarga na memória RAM');
    expect(ram(inDescription).confidence).toBe(55);
    expect(ram(inEquipment).confidence).toBe(60);
    expect(inEquipment.evidences.map((e) => e.description)).toContain("Equipamento indica 'lento'");
  });
});
