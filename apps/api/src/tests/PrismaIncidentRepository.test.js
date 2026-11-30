import { describe, it, expect, vi, beforeEach } from 'vitest';
import { PrismaIncidentRepository } from '../infra/database/repositories/PrismaIncidentRepository.js';

// Não precisa do banco nem do Prisma Client gerado: o client real nunca é instanciado.
vi.mock('../infra/database/prisma/client.js', () => ({ prisma: {}, default: {} }));

// O Prisma ignora filtros `undefined`; o repositório precisa impedir esse cenário.
describe('PrismaIncidentRepository (isolamento por usuário)', () => {
  const client = {
    incident: { create: vi.fn(), findMany: vi.fn(), findFirst: vi.fn(), count: vi.fn() },
  };
  const repository = new PrismaIncidentRepository(client);

  it('findAllByUserId exige userId', async () => {
    await expect(repository.findAllByUserId(undefined)).rejects.toThrow('userId is required');
    expect(client.incident.findMany).not.toHaveBeenCalled();
  });

  it('findById exige userId', async () => {
    await expect(repository.findById('inc-1', undefined)).rejects.toThrow('userId is required');
    expect(client.incident.findFirst).not.toHaveBeenCalled();
  });

  it('findById filtra por id E userId', async () => {
    client.incident.findFirst.mockResolvedValue(null);

    const result = await repository.findById('inc-1', 'user-1');

    expect(result).toBeNull();
    expect(client.incident.findFirst).toHaveBeenCalledWith({
      where: { id: 'inc-1', userId: 'user-1' },
      include: expect.any(Object),
    });
  });

  it('converte o nome do dono e a contagem de diagnósticos vindos do include', async () => {
    client.incident.findMany.mockResolvedValue([
      {
        id: 'inc-1',
        title: 't',
        description: 'd',
        equipment: 'e',
        status: 'OPEN',
        userId: 'user-1',
        user: { name: 'Ana' },
        _count: { diagnoses: 3 },
      },
    ]);

    const [incident] = await repository.findAllByUserId('user-1');

    expect(incident.toPublic()).toMatchObject({ ownerName: 'Ana', diagnosisCount: 3 });
  });

  describe('searchByUserId / searchAll (paginação, busca e filtro)', () => {
    const record = { id: 'inc-1', title: 't', description: 'd', equipment: 'e', status: 'OPEN', userId: 'user-1' };

    beforeEach(() => {
      client.incident.findMany.mockReset().mockResolvedValue([record]);
      client.incident.count.mockReset().mockResolvedValue(25);
    });

    it('searchByUserId exige userId', async () => {
      await expect(repository.searchByUserId(undefined, { page: 1, limit: 10 })).rejects.toThrow('userId is required');
      expect(client.incident.findMany).not.toHaveBeenCalled();
      expect(client.incident.count).not.toHaveBeenCalled();
    });

    it('escopa pelo dono, calcula skip/take e conta com o mesmo filtro', async () => {
      const result = await repository.searchByUserId('user-1', { page: 3, limit: 10 });

      const expectedWhere = { userId: 'user-1' };
      expect(client.incident.findMany).toHaveBeenCalledWith({
        where: expectedWhere,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: 20,
        take: 10,
        include: expect.any(Object),
      });
      expect(client.incident.count).toHaveBeenCalledWith({ where: expectedWhere });
      expect(result.total).toBe(25);
      expect(result.incidents).toHaveLength(1);
      expect(result.incidents[0].id).toBe('inc-1');
    });

    it('aplica status e busca (título OU equipamento, sem diferenciar maiúsculas) junto com o dono', async () => {
      await repository.searchByUserId('user-1', { page: 1, limit: 5, search: 'monitor', status: 'OPEN' });

      const expectedWhere = {
        status: 'OPEN',
        OR: [
          { title: { contains: 'monitor', mode: 'insensitive' } },
          { equipment: { contains: 'monitor', mode: 'insensitive' } },
        ],
        userId: 'user-1',
      };
      expect(client.incident.findMany.mock.calls[0][0].where).toEqual(expectedWhere);
      expect(client.incident.count).toHaveBeenCalledWith({ where: expectedWhere });
    });

    it('searchAll não restringe por dono, mas aplica os filtros', async () => {
      await repository.searchAll({ page: 2, limit: 10, status: 'RESOLVED' });

      const call = client.incident.findMany.mock.calls[0][0];
      expect(call.where).toEqual({ status: 'RESOLVED' });
      expect(call.skip).toBe(10);
      expect(call.take).toBe(10);
    });

    it('sem filtros, o where fica vazio (nada de undefined escondido)', async () => {
      await repository.searchAll({ page: 1, limit: 10 });

      expect(client.incident.findMany.mock.calls[0][0].where).toEqual({});
    });
  });
});
