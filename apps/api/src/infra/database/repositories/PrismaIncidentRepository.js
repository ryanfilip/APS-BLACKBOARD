import { IncidentRepository } from '../../../application/ports/IncidentRepository.js';
import { Incident } from '../../../domain/entities/Incident.js';
import { prisma } from '../prisma/client.js';

function toEntity(record) {
  if (!record) return null;
  return new Incident({
    id: record.id,
    title: record.title,
    description: record.description,
    equipment: record.equipment,
    status: record.status,
    userId: record.userId,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
    ownerName: record.user?.name,
    diagnosisCount: record._count?.diagnoses,
  });
}

// Dados extras de leitura: nome de quem relatou e quantidade de diagnósticos.
const LIST_INCLUDE = {
  user: { select: { name: true } },
  _count: { select: { diagnoses: true } },
};

// No Prisma, um filtro com valor `undefined` é ignorado, o que removeria a restrição de dono.
// Por isso o userId é sempre exigido antes de qualquer consulta.
function assertUserId(userId) {
  if (typeof userId !== 'string' || userId.length === 0) {
    throw new Error('userId is required');
  }
}

// Filtros opcionais da listagem. `userId` nunca é definido aqui: quem escopa pelo dono é o chamador.
function buildFilters({ search, status } = {}) {
  const where = {};
  if (status) where.status = status;
  if (search) {
    where.OR = [
      { title: { contains: search, mode: 'insensitive' } },
      { equipment: { contains: search, mode: 'insensitive' } },
    ];
  }
  return where;
}

export class PrismaIncidentRepository extends IncidentRepository {
  constructor(client = prisma) {
    super();
    this.client = client;
  }

  async create(incident) {
    assertUserId(incident.userId);
    const record = await this.client.incident.create({
      data: {
        title: incident.title,
        description: incident.description,
        equipment: incident.equipment,
        status: incident.status,
        userId: incident.userId,
      },
    });
    return toEntity(record);
  }

  async findAllByUserId(userId) {
    assertUserId(userId);
    const records = await this.client.incident.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: LIST_INCLUDE,
    });
    return records.map(toEntity);
  }

  // `id` desempata createdAt iguais: sem isso a paginação poderia repetir ou pular registros.
  async #search(where, { page, limit }) {
    const [records, total] = await Promise.all([
      this.client.incident.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: (page - 1) * limit,
        take: limit,
        include: LIST_INCLUDE,
      }),
      this.client.incident.count({ where }),
    ]);
    return { incidents: records.map(toEntity), total };
  }

  async searchByUserId(userId, criteria) {
    assertUserId(userId);
    return this.#search({ ...buildFilters(criteria), userId }, criteria);
  }

  async searchAll(criteria) {
    return this.#search(buildFilters(criteria), criteria);
  }

  async findById(id, userId) {
    assertUserId(userId);
    if (typeof id !== 'string' || id.length === 0) return null;

    const record = await this.client.incident.findFirst({ where: { id, userId }, include: LIST_INCLUDE });
    return toEntity(record);
  }

  async findAll() {
    const records = await this.client.incident.findMany({
      orderBy: { createdAt: 'desc' },
      include: LIST_INCLUDE,
    });
    return records.map(toEntity);
  }

  async findByIdUnscoped(id) {
    if (typeof id !== 'string' || id.length === 0) return null;
    const record = await this.client.incident.findUnique({ where: { id }, include: LIST_INCLUDE });
    return toEntity(record);
  }

  async update(incident) {
    const record = await this.client.incident.update({
      where: { id: incident.id },
      data: { title: incident.title, description: incident.description, equipment: incident.equipment },
      include: LIST_INCLUDE,
    });
    return toEntity(record);
  }

  // A FK Diagnosis -> Incident é RESTRICT: os diagnósticos são apagados antes, na mesma transação.
  async delete(id) {
    await this.client.$transaction([
      this.client.diagnosis.deleteMany({ where: { incidentId: id } }),
      this.client.incident.delete({ where: { id } }),
    ]);
  }

  async updateStatus(id, status) {
    const record = await this.client.incident.update({
      where: { id },
      data: { status },
      include: LIST_INCLUDE,
    });
    return toEntity(record);
  }
}
