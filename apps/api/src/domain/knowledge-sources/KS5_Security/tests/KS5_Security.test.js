import { describe, expect, it } from 'vitest';
import { makeBlackboard, describeKeywordKnowledgeSource } from '../../tests/ksTestHelpers.js';
import { KS5_Security } from '../KS5_Security.js';

describeKeywordKnowledgeSource({
  KsClass: KS5_Security,
  expectedName: 'KS5_Security',
  specKeywords: ['vírus', 'bloqueado', 'permissão', 'lentidão extrema', 'ransomware', 'acesso negado', 'pop-up'],
  scenario: {
    description: 'O arquivo está bloqueado com acesso negado e aparece pop-up de vírus',
    equipment: 'Notebook Samsung',
    expected: [
      {
        description: 'Possível infecção por malware',
        confidence: 85,
        symptoms: ['vírus', 'pop-up', 'bloqueado'],
      },
      { description: 'Política de permissões restritiva', confidence: 70, symptoms: ['acesso negado', 'bloqueado'] },
      { description: 'Firewall bloqueando serviço', confidence: 70, symptoms: ['acesso negado', 'bloqueado'] },
    ],
  },
  refutationScenario: {
    description: 'Sem vírus detectado, mas o arquivo está bloqueado',
    hypothesis: 'Possível infecção por malware',
    phrase: 'sem virus',
    confidence: 40,
  },
});

describe('KS5_Security (casos específicos)', () => {
  const ks = new KS5_Security();

  it('"ransomware" gera somente a hipótese de malware', () => {
    const bb = makeBlackboard({ description: 'Os arquivos foram criptografados por um ransomware' });

    ks.execute(bb);

    expect(bb.hypotheses.map((h) => h.description)).toEqual(['Possível infecção por malware']);
  });

  it('"permissão" gera somente a hipótese de política de permissões', () => {
    const bb = makeBlackboard({ description: 'Não tenho permissão para abrir a pasta' });

    ks.execute(bb);

    expect(bb.hypotheses.map((h) => h.description)).toEqual(['Política de permissões restritiva']);
  });

  it('reconhece "permissões" (plural) e "popup" sem hífen', () => {
    const permissions = makeBlackboard({ description: 'Não tenho permissões nessa pasta' });
    const popup = makeBlackboard({ description: 'Aparece um popup estranho' });

    ks.execute(permissions);
    ks.execute(popup);

    expect(permissions.hypotheses.map((h) => h.description)).toEqual(['Política de permissões restritiva']);
    expect(popup.hypotheses.map((h) => h.description)).toEqual(['Possível infecção por malware']);
  });
});
