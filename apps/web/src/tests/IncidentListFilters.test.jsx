import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import IncidentList from '../pages/IncidentList.jsx';
import api from '../services/api.js';

vi.mock('../services/api.js', () => ({ default: { get: vi.fn(), post: vi.fn() } }));

const makeIncident = (n, overrides = {}) => ({
  id: String(n),
  title: `Chamado ${n}`,
  description: 'Descrição do chamado de teste.',
  equipment: `Equipamento ${n}`,
  status: 'OPEN',
  diagnosisCount: 0,
  ...overrides,
});

// Servidor falso: aplica busca, status e paginação como a API faz.
function serveIncidents(all) {
  api.get.mockImplementation(async (url, { params }) => {
    const term = params.search?.toLowerCase();
    const matches = all
      .filter((incident) => !params.status || incident.status === params.status)
      .filter(
        (incident) => !term || [incident.title, incident.equipment].some((value) => value.toLowerCase().includes(term)),
      );
    const start = (params.page - 1) * params.limit;
    return {
      data: {
        incidents: matches.slice(start, start + params.limit),
        pagination: {
          page: params.page,
          limit: params.limit,
          total: matches.length,
          totalPages: Math.ceil(matches.length / params.limit),
        },
      },
    };
  });
}

const lastParams = () => api.get.mock.calls.at(-1)[1].params;
const callsWith = (predicate) => api.get.mock.calls.filter(([, config]) => predicate(config.params));

function renderList(props = {}) {
  return render(
    <MemoryRouter>
      <IncidentList {...props} />
    </MemoryRouter>,
  );
}

const manyIncidents = (count) => Array.from({ length: count }, (_, index) => makeIncident(index + 1));

describe('IncidentList: busca, filtro e paginação', () => {
  beforeEach(() => {
    api.get.mockReset();
    api.post.mockReset();
  });

  it('a primeira consulta pede a página 1 com 10 itens, sem busca nem status', async () => {
    serveIncidents(manyIncidents(3));

    renderList();
    await screen.findByText('Chamado 1');

    expect(api.get).toHaveBeenCalledTimes(1);
    expect(api.get).toHaveBeenCalledWith('/incidents', { params: { page: 1, limit: 10 } });
  });

  it('mostra a barra de busca e o filtro de status em português', async () => {
    serveIncidents(manyIncidents(1));

    renderList();
    await screen.findByText('Chamado 1');

    expect(screen.getByRole('searchbox', { name: 'Buscar chamados' }).getAttribute('placeholder')).toBe(
      'Buscar por título ou equipamento',
    );
    const options = [...screen.getByRole('combobox', { name: 'Filtrar por status' }).querySelectorAll('option')];
    expect(options.map((option) => option.textContent)).toEqual([
      'Status: todos',
      'Status: Aberto',
      'Status: Em andamento',
      'Status: Resolvido',
    ]);
  });

  it('busca depois de uma pausa na digitação (debounce) e usa só o termo final', async () => {
    serveIncidents([makeIncident(1, { title: 'Monitor sem imagem' }), makeIncident(2, { title: 'Teclado quebrado' })]);

    renderList();
    await screen.findByText('Monitor sem imagem');
    const box = screen.getByRole('searchbox', { name: 'Buscar chamados' });

    fireEvent.change(box, { target: { value: 'mon' } });
    fireEvent.change(box, { target: { value: 'monit' } });
    fireEvent.change(box, { target: { value: 'monitor' } });

    await waitFor(() => expect(screen.queryByText('Teclado quebrado')).toBeNull());
    expect(screen.getByText('Monitor sem imagem')).toBeTruthy();
    expect(callsWith((params) => params.search)).toHaveLength(1);
    expect(lastParams()).toEqual({ page: 1, limit: 10, search: 'monitor' });
  });

  it('Enter aplica a busca na hora, sem esperar o debounce', async () => {
    serveIncidents([makeIncident(1, { title: 'Monitor' }), makeIncident(2, { title: 'Teclado' })]);

    renderList();
    await screen.findByText('Teclado');
    const box = screen.getByRole('searchbox', { name: 'Buscar chamados' });

    fireEvent.change(box, { target: { value: 'teclado' } });
    fireEvent.submit(box.closest('form'));

    expect(lastParams().search).toBe('teclado');
    await waitFor(() => expect(screen.queryByText('Monitor')).toBeNull());
  });

  it('a caixa de busca não perde o foco nem o texto enquanto a lista recarrega', async () => {
    serveIncidents(manyIncidents(2));

    renderList();
    await screen.findByText('Chamado 1');
    const box = screen.getByRole('searchbox', { name: 'Buscar chamados' });
    box.focus();
    fireEvent.change(box, { target: { value: 'chamado' } });

    await waitFor(() => expect(lastParams().search).toBe('chamado'));
    await screen.findByText('Chamado 2');

    expect(screen.getByRole('searchbox', { name: 'Buscar chamados' })).toBe(box);
    expect(document.activeElement).toBe(box);
    expect(box.value).toBe('chamado');
  });

  it('filtrar por status envia o status e mostra só os chamados daquele status', async () => {
    serveIncidents([
      makeIncident(1, { title: 'Aberto um' }),
      makeIncident(2, { title: 'Resolvido um', status: 'RESOLVED' }),
    ]);

    renderList();
    await screen.findByText('Aberto um');
    fireEvent.change(screen.getByRole('combobox', { name: 'Filtrar por status' }), { target: { value: 'RESOLVED' } });

    await waitFor(() => expect(screen.queryByText('Aberto um')).toBeNull());
    expect(screen.getByText('Resolvido um')).toBeTruthy();
    expect(lastParams()).toEqual({ page: 1, limit: 10, status: 'RESOLVED' });
  });

  describe('paginação', () => {
    it('mostra o resumo, a página atual e os botões Anterior/Próxima', async () => {
      serveIncidents(manyIncidents(25));

      renderList();
      await screen.findByText('Chamado 1');

      expect(screen.getByText('Mostrando 1–10 de 25 chamados')).toBeTruthy();
      expect(screen.getByText('Página 1 de 3')).toBeTruthy();
      expect(screen.getByRole('button', { name: 'Anterior' }).disabled).toBe(true);
      expect(screen.getByRole('button', { name: 'Próxima' }).disabled).toBe(false);
    });

    it('Próxima pede a página seguinte e Anterior volta', async () => {
      serveIncidents(manyIncidents(25));

      renderList();
      await screen.findByText('Chamado 1');
      fireEvent.click(screen.getByRole('button', { name: 'Próxima' }));

      expect(await screen.findByText('Chamado 11')).toBeTruthy();
      expect(screen.queryByText('Chamado 1')).toBeNull();
      expect(lastParams().page).toBe(2);
      expect(screen.getByText('Mostrando 11–20 de 25 chamados')).toBeTruthy();
      expect(screen.getByText('Página 2 de 3')).toBeTruthy();

      fireEvent.click(screen.getByRole('button', { name: 'Anterior' }));

      expect(await screen.findByText('Chamado 1')).toBeTruthy();
      expect(lastParams().page).toBe(1);
    });

    it('na última página, Próxima fica desabilitado e o resumo reflete os itens restantes', async () => {
      serveIncidents(manyIncidents(25));

      renderList();
      await screen.findByText('Chamado 1');
      fireEvent.click(screen.getByRole('button', { name: 'Próxima' }));
      await screen.findByText('Chamado 11');
      fireEvent.click(screen.getByRole('button', { name: 'Próxima' }));

      expect(await screen.findByText('Chamado 25')).toBeTruthy();
      expect(screen.getByText('Mostrando 21–25 de 25 chamados')).toBeTruthy();
      expect(screen.getByRole('button', { name: 'Próxima' }).disabled).toBe(true);
    });

    it('com uma única página, não mostra os botões de navegação', async () => {
      serveIncidents(manyIncidents(10));

      renderList();
      await screen.findByText('Chamado 1');

      expect(screen.queryByRole('button', { name: 'Próxima' })).toBeNull();
      expect(screen.queryByRole('button', { name: 'Anterior' })).toBeNull();
      expect(screen.getByText('Mostrando 1–10 de 10 chamados')).toBeTruthy();
    });

    it('usa o singular quando há um só chamado', async () => {
      serveIncidents(manyIncidents(1));

      renderList();

      expect(await screen.findByText('Mostrando 1–1 de 1 chamado')).toBeTruthy();
    });

    it('mudar o status volta para a página 1', async () => {
      serveIncidents(manyIncidents(25));

      renderList();
      await screen.findByText('Chamado 1');
      fireEvent.click(screen.getByRole('button', { name: 'Próxima' }));
      await screen.findByText('Chamado 11');

      fireEvent.change(screen.getByRole('combobox', { name: 'Filtrar por status' }), { target: { value: 'OPEN' } });

      await waitFor(() => expect(lastParams()).toEqual({ page: 1, limit: 10, status: 'OPEN' }));
    });

    it('mudar a busca volta para a página 1', async () => {
      serveIncidents(manyIncidents(25));

      renderList();
      await screen.findByText('Chamado 1');
      fireEvent.click(screen.getByRole('button', { name: 'Próxima' }));
      await screen.findByText('Chamado 11');

      fireEvent.change(screen.getByRole('searchbox', { name: 'Buscar chamados' }), { target: { value: 'chamado' } });

      await waitFor(() => expect(lastParams()).toEqual({ page: 1, limit: 10, search: 'chamado' }));
    });

    it('se a página pedida deixou de existir, volta para a última página', async () => {
      const page = (incidents, pagination) => ({ data: { incidents, pagination } });
      api.get
        .mockResolvedValueOnce(page(manyIncidents(10), { page: 1, limit: 10, total: 11, totalPages: 2 }))
        // Entre uma consulta e outra, um chamado foi excluído: a página 2 não existe mais.
        .mockResolvedValueOnce(page([], { page: 2, limit: 10, total: 10, totalPages: 1 }))
        .mockResolvedValueOnce(page(manyIncidents(10), { page: 1, limit: 10, total: 10, totalPages: 1 }));

      renderList();
      await screen.findByText('Chamado 1');
      fireEvent.click(screen.getByRole('button', { name: 'Próxima' }));

      await waitFor(() => expect(lastParams().page).toBe(1));
      expect(api.get).toHaveBeenCalledTimes(3);
      expect(await screen.findByText('Mostrando 1–10 de 10 chamados')).toBeTruthy();
    });
  });

  describe('sem resultados', () => {
    it('com filtros ativos, avisa e oferece "Limpar filtros", que restaura a lista', async () => {
      serveIncidents(manyIncidents(3));

      renderList();
      await screen.findByText('Chamado 1');
      fireEvent.change(screen.getByRole('combobox', { name: 'Filtrar por status' }), { target: { value: 'RESOLVED' } });

      expect(await screen.findByText(/Nenhum chamado encontrado para os filtros aplicados/)).toBeTruthy();
      expect(screen.queryByText(/ainda não relatou/)).toBeNull();

      fireEvent.click(screen.getByRole('button', { name: 'Limpar filtros' }));

      expect(await screen.findByText('Chamado 1')).toBeTruthy();
      expect(lastParams()).toEqual({ page: 1, limit: 10 });
      expect(screen.getByRole('searchbox', { name: 'Buscar chamados' }).value).toBe('');
      expect(screen.getByRole('combobox', { name: 'Filtrar por status' }).value).toBe('');
    });

    it('sem filtros e sem chamados, mantém a mensagem original', async () => {
      serveIncidents([]);

      renderList();

      expect(await screen.findByText(/ainda não relatou nenhum problema/i)).toBeTruthy();
      expect(screen.queryByRole('button', { name: 'Limpar filtros' })).toBeNull();
    });
  });

  it('um erro ao paginar mostra o alerta em português e mantém a barra de busca', async () => {
    api.get.mockResolvedValueOnce({
      data: { incidents: manyIncidents(10), pagination: { page: 1, limit: 10, total: 25, totalPages: 3 } },
    });
    api.get.mockRejectedValueOnce({ response: { data: { error: 'Erro interno do servidor' } } });

    renderList();
    await screen.findByText('Chamado 1');
    fireEvent.click(screen.getByRole('button', { name: 'Próxima' }));

    expect((await screen.findByRole('alert')).textContent).toBe('Erro interno do servidor');
    expect(screen.getByRole('searchbox', { name: 'Buscar chamados' })).toBeTruthy();
  });
});
