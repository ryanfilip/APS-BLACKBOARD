import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';

// Prisma falso em memória: permite testar as rotas HTTP de ponta a ponta sem banco.
const { rows, fakePrisma } = vi.hoisted(() => {
  const rows = [];
  // Imita o que o Prisma faz com where (userId, status, OR/contains), ordenação, skip e take.
  const queryIncidents = (list, { where = {}, skip = 0, take } = {}, paginate = true) => {
    const term = where.OR?.[0]?.title?.contains?.toLowerCase();
    const matches = list
      .filter((r) => where.userId === undefined || r.userId === where.userId)
      .filter((r) => !where.status || r.status === where.status)
      .filter((r) => !term || [r.title, r.equipment].some((value) => value.toLowerCase().includes(term)))
      .sort((a, b) => b.createdAt - a.createdAt || b.id.localeCompare(a.id));
    return paginate ? matches.slice(skip, take === undefined ? undefined : skip + take) : matches;
  };
  const fakePrisma = {
    incident: {
      create: async ({ data }) => {
        const now = new Date();
        const record = {
          id: `inc-${rows.length + 1}`,
          status: 'OPEN',
          createdAt: now,
          updatedAt: now,
          ...data,
        };
        rows.push(record);
        return record;
      },
      findMany: async (args) => queryIncidents(rows, args),
      count: async ({ where }) => queryIncidents(rows, { where }, false).length,
      findFirst: async ({ where }) => rows.find((r) => r.id === where.id && r.userId === where.userId) ?? null,
    },
    user: {},
  };
  return { rows, fakePrisma };
});

vi.mock('../infra/database/prisma/client.js', () => ({ prisma: fakePrisma, default: fakePrisma }));

const { default: app } = await import('../app.js');
const { jwtTokenService } = await import('../infra/security/JwtTokenService.js');

const tokenFor = (id) => jwtTokenService.sign({ sub: id, email: `${id}@exemplo.com`, role: 'USER' });
const auth = (id) => ({ Authorization: `Bearer ${tokenFor(id)}` });

const validBody = {
  title: 'Monitor sem imagem',
  description: 'O monitor liga, mas a tela fica preta o tempo todo.',
  equipment: 'Monitor LG',
};

describe('/api/incidents', () => {
  beforeEach(() => {
    rows.length = 0;
  });

  it('exige autenticação em todas as rotas', async () => {
    expect((await request(app).get('/api/incidents')).status).toBe(401);
    expect((await request(app).post('/api/incidents').send(validBody)).status).toBe(401);
    expect((await request(app).get('/api/incidents/inc-1')).status).toBe(401);
  });

  it('POST cria incidente OPEN do usuário logado e ignora userId/status do corpo', async () => {
    const response = await request(app)
      .post('/api/incidents')
      .set(auth('user-a'))
      .send({ ...validBody, userId: 'user-b', status: 'RESOLVED' });

    expect(response.status).toBe(201);
    expect(response.body.incident).toMatchObject({ title: validBody.title, status: 'OPEN' });
    expect(rows[0].userId).toBe('user-a');
  });

  it('POST valida o payload com mensagens em português (400)', async () => {
    const response = await request(app)
      .post('/api/incidents')
      .set(auth('user-a'))
      .send({ title: 'ab', description: 'curta', equipment: 'x' });

    expect(response.status).toBe(400);
    const messages = response.body.details.map((d) => d.message);
    expect(messages).toContain('O título deve ter no mínimo 3 caracteres');
    expect(messages).toContain('A descrição deve ter no mínimo 10 caracteres');
    expect(messages).toContain('O equipamento deve ter no mínimo 2 caracteres');
  });

  it('GET lista somente os incidentes do próprio usuário', async () => {
    await request(app).post('/api/incidents').set(auth('user-a')).send(validBody);
    await request(app).post('/api/incidents').set(auth('user-b')).send(validBody);

    const response = await request(app).get('/api/incidents').set(auth('user-a'));

    expect(response.status).toBe(200);
    expect(response.body.incidents).toHaveLength(1);
  });

  it('GET /:id retorna o incidente do dono', async () => {
    const created = await request(app).post('/api/incidents').set(auth('user-a')).send(validBody);

    const response = await request(app).get(`/api/incidents/${created.body.incident.id}`).set(auth('user-a'));

    expect(response.status).toBe(200);
    expect(response.body.incident.id).toBe(created.body.incident.id);
  });

  it('GET /:id de outro usuário responde 404 em português', async () => {
    const created = await request(app).post('/api/incidents').set(auth('user-a')).send(validBody);

    const response = await request(app).get(`/api/incidents/${created.body.incident.id}`).set(auth('user-b'));

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: 'Incidente não encontrado' });
  });

  describe('GET /incidents com paginação, busca e filtro', () => {
    const seed = async (userId, count, prefix = 'Chamado') => {
      for (let n = 1; n <= count; n += 1) {
        await request(app)
          .post('/api/incidents')
          .set(auth(userId))
          .send({ ...validBody, title: `${prefix} ${n}` });
      }
    };

    it('sem parâmetros: página 1, 10 por página, com o total de registros', async () => {
      await seed('user-a', 12);

      const response = await request(app).get('/api/incidents').set(auth('user-a'));

      expect(response.status).toBe(200);
      expect(response.body.incidents).toHaveLength(10);
      expect(response.body.pagination).toEqual({ page: 1, limit: 10, total: 12, totalPages: 2 });
    });

    it('navega pelas páginas sem repetir nem perder chamados', async () => {
      await seed('user-a', 12);

      const get = (page) => request(app).get('/api/incidents').query({ page, limit: 5 }).set(auth('user-a'));
      const [first, second, third] = await Promise.all([get(1), get(2), get(3)]);

      expect(third.body.incidents).toHaveLength(2);
      expect(third.body.pagination).toEqual({ page: 3, limit: 5, total: 12, totalPages: 3 });
      const ids = [first, second, third].flatMap((r) => r.body.incidents.map((i) => i.id));
      expect(new Set(ids).size).toBe(12);
    });

    it('página além do fim devolve lista vazia, mantendo o total', async () => {
      await seed('user-a', 3);

      const response = await request(app).get('/api/incidents?page=5').set(auth('user-a'));

      expect(response.status).toBe(200);
      expect(response.body.incidents).toEqual([]);
      expect(response.body.pagination).toMatchObject({ page: 5, total: 3, totalPages: 1 });
    });

    it('sem chamados: total 0 e totalPages 0', async () => {
      const response = await request(app).get('/api/incidents').set(auth('user-a'));

      expect(response.body.incidents).toEqual([]);
      expect(response.body.pagination).toEqual({ page: 1, limit: 10, total: 0, totalPages: 0 });
    });

    it('search procura em título e equipamento, sem diferenciar maiúsculas', async () => {
      await request(app)
        .post('/api/incidents')
        .set(auth('user-a'))
        .send({ ...validBody, title: 'Teclado quebrado', equipment: 'Teclado Logitech' });
      await request(app)
        .post('/api/incidents')
        .set(auth('user-a'))
        .send({ ...validBody, title: 'Sem imagem', equipment: 'Monitor LG' });
      await request(app)
        .post('/api/incidents')
        .set(auth('user-a'))
        .send({ ...validBody, title: 'MONITOR piscando', equipment: 'Tela Samsung' });

      const response = await request(app).get('/api/incidents').query({ search: 'monitor' }).set(auth('user-a'));

      expect(response.body.incidents.map((i) => i.title).sort()).toEqual(['MONITOR piscando', 'Sem imagem']);
      expect(response.body.pagination.total).toBe(2);
    });

    it('status filtra pelo status e combina com search e paginação', async () => {
      await seed('user-a', 4, 'Monitor');
      rows[0].status = 'RESOLVED';
      rows[1].status = 'RESOLVED';
      rows[2].status = 'IN_PROGRESS';

      const resolved = await request(app).get('/api/incidents?status=RESOLVED').set(auth('user-a'));
      const combined = await request(app)
        .get('/api/incidents')
        .query({ status: 'RESOLVED', search: 'monitor', limit: 1, page: 2 })
        .set(auth('user-a'));

      expect(resolved.body.incidents.every((i) => i.status === 'RESOLVED')).toBe(true);
      expect(resolved.body.pagination.total).toBe(2);
      expect(combined.body.incidents).toHaveLength(1);
      expect(combined.body.pagination).toEqual({ page: 2, limit: 1, total: 2, totalPages: 2 });
    });

    it('o total e os filtros nunca vazam chamados de outro usuário', async () => {
      await seed('user-a', 2, 'Monitor');
      await seed('user-b', 5, 'Monitor');

      const response = await request(app)
        .get('/api/incidents')
        .query({ search: 'monitor', userId: 'user-b' })
        .set(auth('user-a'));

      expect(response.body.pagination.total).toBe(2);
      expect(response.body.incidents.every((i) => !('userId' in i))).toBe(true);
    });

    it('parâmetros vazios são ignorados', async () => {
      await seed('user-a', 1);

      const response = await request(app).get('/api/incidents?page=&limit=&search=&status=').set(auth('user-a'));

      expect(response.status).toBe(200);
      expect(response.body.pagination).toMatchObject({ page: 1, limit: 10, total: 1 });
    });

    it.each([
      ['page=0', 'A página deve ser um número inteiro maior ou igual a 1'],
      ['page=abc', 'A página deve ser um número inteiro maior ou igual a 1'],
      ['page=1.5', 'A página deve ser um número inteiro maior ou igual a 1'],
      ['limit=0', 'O limite deve ser um número inteiro entre 1 e 50'],
      ['limit=51', 'O limite deve ser um número inteiro entre 1 e 50'],
      ['status=FECHADO', 'Status inválido: use OPEN, IN_PROGRESS ou RESOLVED'],
      [`search=${'x'.repeat(101)}`, 'A busca deve ter no máximo 100 caracteres'],
    ])('rejeita %s com 400 em português', async (query, message) => {
      const response = await request(app).get(`/api/incidents?${query}`).set(auth('user-a'));

      expect(response.status).toBe(400);
      expect(response.body.error).toBe(message);
    });
  });
});
