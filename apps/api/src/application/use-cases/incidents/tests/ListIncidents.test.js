import { describe, expect, it, vi } from 'vitest';
import { Incident } from '../../../../domain/entities/Incident.js';
import { ValidationError } from '../../../../domain/errors/DomainErrors.js';
import { DEFAULT_LIMIT, ListIncidents, MAX_LIMIT } from '../ListIncidents.js';

const makeIncident = (overrides = {}) =>
  new Incident({
    id: 'inc-1',
    title: 'Impressora parada',
    description: 'A impressora não imprime nenhum documento.',
    equipment: 'Impressora HP',
    status: 'OPEN',
    userId: 'user-1',
    createdAt: new Date('2026-11-14T10:00:00Z'),
    updatedAt: new Date('2026-11-14T10:00:00Z'),
    ...overrides,
  });

const makeRepository = (incidents = [makeIncident()], total = incidents.length) => ({
  searchByUserId: vi.fn().mockResolvedValue({ incidents, total }),
  searchAll: vi.fn().mockResolvedValue({ incidents, total }),
});

describe('ListIncidents', () => {
  it('USER: busca só os incidentes do usuário, com os padrões página 1 e 10 por página', async () => {
    const incidentRepository = makeRepository([makeIncident(), makeIncident({ id: 'inc-2' })], 2);
    const useCase = new ListIncidents({ incidentRepository });

    const { incidents, pagination } = await useCase.execute({ userId: 'user-1', role: 'USER' });

    expect(incidentRepository.searchByUserId).toHaveBeenCalledWith('user-1', {
      page: 1,
      limit: DEFAULT_LIMIT,
      search: undefined,
      status: undefined,
    });
    expect(incidentRepository.searchAll).not.toHaveBeenCalled();
    expect(incidents).toHaveLength(2);
    expect(incidents[0]).not.toHaveProperty('userId');
    expect(pagination).toEqual({ page: 1, limit: 10, total: 2, totalPages: 1 });
  });

  it.each(['TECH', 'ADMIN'])('%s: busca em todos os incidentes', async (role) => {
    const incidentRepository = makeRepository();
    const useCase = new ListIncidents({ incidentRepository });

    await useCase.execute({ userId: 'staff-1', role });

    expect(incidentRepository.searchAll).toHaveBeenCalledTimes(1);
    expect(incidentRepository.searchByUserId).not.toHaveBeenCalled();
  });

  it('repassa página, limite, status e a busca sem espaços nas pontas', async () => {
    const incidentRepository = makeRepository([], 0);
    const useCase = new ListIncidents({ incidentRepository });

    await useCase.execute({ userId: 'user-1', page: 3, limit: 5, search: '  monitor  ', status: 'RESOLVED' });

    expect(incidentRepository.searchByUserId).toHaveBeenCalledWith('user-1', {
      page: 3,
      limit: 5,
      search: 'monitor',
      status: 'RESOLVED',
    });
  });

  it('busca em branco equivale a sem busca', async () => {
    const incidentRepository = makeRepository();
    const useCase = new ListIncidents({ incidentRepository });

    await useCase.execute({ userId: 'user-1', search: '   ' });

    expect(incidentRepository.searchByUserId.mock.calls[0][1].search).toBeUndefined();
  });

  it('calcula totalPages arredondando para cima (0 quando não há registros)', async () => {
    const useCase = new ListIncidents({ incidentRepository: makeRepository([makeIncident()], 21) });
    const empty = new ListIncidents({ incidentRepository: makeRepository([], 0) });

    expect((await useCase.execute({ userId: 'user-1', limit: 10 })).pagination.totalPages).toBe(3);
    expect((await empty.execute({ userId: 'user-1' })).pagination).toMatchObject({ total: 0, totalPages: 0 });
  });

  it('lança ValidationError sem userId', async () => {
    const incidentRepository = makeRepository();
    const useCase = new ListIncidents({ incidentRepository });

    await expect(useCase.execute({})).rejects.toBeInstanceOf(ValidationError);
    expect(incidentRepository.searchByUserId).not.toHaveBeenCalled();
    expect(incidentRepository.searchAll).not.toHaveBeenCalled();
  });

  it.each([
    [{ page: 0 }],
    [{ page: -1 }],
    [{ page: 1.5 }],
    [{ page: '2' }],
    [{ limit: 0 }],
    [{ limit: MAX_LIMIT + 1 }],
    [{ limit: 2.5 }],
    [{ status: 'FECHADO' }],
    [{ search: 'x'.repeat(101) }],
  ])('rejeita parâmetros inválidos %j sem consultar o repositório', async (params) => {
    const incidentRepository = makeRepository();
    const useCase = new ListIncidents({ incidentRepository });

    await expect(useCase.execute({ userId: 'user-1', ...params })).rejects.toBeInstanceOf(ValidationError);
    expect(incidentRepository.searchByUserId).not.toHaveBeenCalled();
  });
});
