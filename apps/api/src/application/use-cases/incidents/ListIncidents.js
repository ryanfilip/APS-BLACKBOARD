import { INCIDENT_STATUSES } from '../../../domain/entities/Incident.js';
import { isStaff } from '../../../domain/entities/User.js';
import { ValidationError } from '../../../domain/errors/DomainErrors.js';

export const DEFAULT_PAGE = 1;
export const DEFAULT_LIMIT = 10;
export const MAX_LIMIT = 50;
export const MAX_SEARCH_LENGTH = 100;

export class ListIncidents {
  constructor({ incidentRepository }) {
    this.incidentRepository = incidentRepository;
  }

  /**
   * USER lista só os próprios incidentes; TECH/ADMIN listam todos (fila de atendimento).
   * Paginação (`page`, `limit`), busca por título/equipamento (`search`) e filtro de `status`.
   * Devolve a página pedida e `pagination` com o total de registros que atendem aos filtros.
   */
  async execute({ userId, role, page = DEFAULT_PAGE, limit = DEFAULT_LIMIT, search, status } = {}) {
    if (typeof userId !== 'string' || userId.length === 0) {
      throw new ValidationError('O usuário é obrigatório');
    }
    if (!Number.isInteger(page) || page < 1) {
      throw new ValidationError('A página deve ser um número inteiro maior ou igual a 1');
    }
    if (!Number.isInteger(limit) || limit < 1 || limit > MAX_LIMIT) {
      throw new ValidationError(`O limite deve ser um número inteiro entre 1 e ${MAX_LIMIT}`);
    }
    if (status !== undefined && !INCIDENT_STATUSES.includes(status)) {
      throw new ValidationError('Status inválido: use OPEN, IN_PROGRESS ou RESOLVED');
    }
    const term = typeof search === 'string' ? search.trim() : '';
    if (term.length > MAX_SEARCH_LENGTH) {
      throw new ValidationError(`A busca deve ter no máximo ${MAX_SEARCH_LENGTH} caracteres`);
    }

    const criteria = { page, limit, search: term === '' ? undefined : term, status };
    const { incidents, total } = isStaff(role)
      ? await this.incidentRepository.searchAll(criteria)
      : await this.incidentRepository.searchByUserId(userId, criteria);

    return {
      incidents: incidents.map((incident) => incident.toPublic()),
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }
}
