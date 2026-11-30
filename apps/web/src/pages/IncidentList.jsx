import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import StatusBadge, { STATUS_LABELS } from '../components/StatusBadge.jsx';
import api from '../services/api.js';

export const PAGE_SIZE = 10;
const SEARCH_DEBOUNCE_MS = 300;
const INITIAL_QUERY = { search: '', status: '', page: 1 };

/** Aplica um termo de busca; um termo diferente do atual volta para a página 1. */
const withSearch = (term) => (current) => (current.search === term ? current : { ...current, search: term, page: 1 });

const FIELD_CLASS =
  'rounded border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600';
const PAGER_BUTTON_CLASS =
  'rounded border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50';

/** `staff` (TECH/ADMIN): a lista é a fila de atendimento com os chamados de todos os usuários. */
export default function IncidentList({ staff = false }) {
  const [incidents, setIncidents] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [fetching, setFetching] = useState(false);
  const [error, setError] = useState('');
  const [runningId, setRunningId] = useState(null);
  const [runError, setRunError] = useState('');
  // `searchInput` é o que está digitado; `query.search` é o termo já aplicado (após o debounce).
  const [searchInput, setSearchInput] = useState('');
  const [query, setQuery] = useState(INITIAL_QUERY);
  const navigate = useNavigate();

  // Aplica a busca 300 ms depois da última tecla; um termo novo volta para a página 1.
  useEffect(() => {
    const timer = setTimeout(() => setQuery(withSearch(searchInput.trim())), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    let cancelled = false;
    const params = { page: query.page, limit: PAGE_SIZE };
    if (query.search) params.search = query.search;
    if (query.status) params.status = query.status;

    setFetching(true);
    api
      .get('/incidents', { params })
      .then(({ data }) => {
        if (cancelled) return;
        setError('');
        setIncidents(data.incidents);
        setPagination(data.pagination ?? null);
        // A página pedida deixou de existir (ex.: chamados excluídos): volta para a última.
        if (data.incidents.length === 0 && data.pagination?.total > 0 && query.page > 1) {
          setQuery((current) => ({ ...current, page: Math.max(1, data.pagination.totalPages) }));
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.response?.data?.error ?? 'Não foi possível carregar seus chamados.');
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
          setFetching(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [query]);

  function handleStatusChange(event) {
    const status = event.target.value;
    setQuery((current) => ({ ...current, status, page: 1 }));
  }

  function handleSearchSubmit(event) {
    event.preventDefault();
    setQuery(withSearch(searchInput.trim()));
  }

  function clearFilters() {
    setSearchInput('');
    setQuery(INITIAL_QUERY);
  }

  function goToPage(page) {
    setQuery((current) => ({ ...current, page }));
  }

  const hasFilters = query.search !== '' || query.status !== '';
  const totalPages = pagination?.totalPages ?? 1;
  const firstItem = pagination ? (pagination.page - 1) * pagination.limit + 1 : 0;
  const lastItem = pagination ? firstItem + incidents.length - 1 : 0;

  async function handleDiagnose(incidentId) {
    setRunError('');
    setRunningId(incidentId);
    try {
      await api.post(`/incidents/${incidentId}/diagnose`);
      navigate(`/incidents/${incidentId}/diagnosis`);
    } catch (err) {
      setRunError(err.response?.data?.error ?? 'Não foi possível executar o diagnóstico. Tente novamente.');
      setRunningId(null);
    }
  }

  return (
    <section aria-labelledby="incident-list-title">
      <h2 id="incident-list-title" className="text-lg font-semibold text-slate-900">
        {staff ? 'Todos os chamados' : 'Meus chamados'}
      </h2>

      <form role="search" onSubmit={handleSearchSubmit} className="mt-4 flex flex-col gap-3 sm:flex-row">
        <label htmlFor="incident-search" className="sr-only">
          Buscar chamados
        </label>
        <input
          id="incident-search"
          type="search"
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
          placeholder="Buscar por título ou equipamento"
          maxLength={100}
          className={`${FIELD_CLASS} min-w-0 flex-1`}
        />
        <label htmlFor="incident-status" className="sr-only">
          Filtrar por status
        </label>
        <select id="incident-status" value={query.status} onChange={handleStatusChange} className={FIELD_CLASS}>
          <option value="">Status: todos</option>
          {Object.entries(STATUS_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              Status: {label}
            </option>
          ))}
        </select>
      </form>

      {loading && <p className="mt-4 text-slate-500">Carregando chamados...</p>}

      {!loading && error && (
        <p role="alert" className="mt-4 rounded bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      {!loading && !error && incidents.length === 0 && (
        <p className="mt-4 rounded border border-dashed border-slate-300 bg-white px-4 py-6 text-center text-slate-600">
          {hasFilters
            ? 'Nenhum chamado encontrado para os filtros aplicados.'
            : staff
              ? 'Nenhum chamado foi aberto ainda.'
              : 'Você ainda não relatou nenhum problema. Use o botão acima para registrar o primeiro.'}
          {hasFilters && (
            <>
              {' '}
              <button type="button" onClick={clearFilters} className="font-medium text-teal-800 underline">
                Limpar filtros
              </button>
            </>
          )}
        </p>
      )}

      {runError && (
        <p role="alert" className="mt-4 rounded bg-red-50 px-3 py-2 text-sm text-red-700">
          {runError}
        </p>
      )}

      {!loading && !error && incidents.length > 0 && (
        <>
          {pagination && (
            <p role="status" className="mt-4 text-sm text-slate-600">
              {`Mostrando ${firstItem}–${lastItem} de ${pagination.total} ${pagination.total === 1 ? 'chamado' : 'chamados'}`}
            </p>
          )}
          <ul aria-busy={fetching} className={`mt-3 space-y-3 transition-opacity ${fetching ? 'opacity-60' : ''}`}>
            {incidents.map((incident) => (
              <li
                key={incident.id}
                className="flex items-center justify-between gap-4 rounded-lg bg-white p-4 shadow-sm"
              >
                <div className="min-w-0">
                  <h3 className="truncate font-medium text-slate-900">{incident.title}</h3>
                  <p className="mt-0.5 text-sm text-slate-600">Equipamento: {incident.equipment}</p>
                  {staff && incident.ownerName && (
                    <p className="mt-0.5 text-sm text-slate-600">Relatado por: {incident.ownerName}</p>
                  )}
                  <StatusBadge status={incident.status} className="mt-2" />
                </div>

                <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
                  <button
                    type="button"
                    onClick={() => handleDiagnose(incident.id)}
                    disabled={runningId !== null}
                    className="rounded bg-teal-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-60"
                  >
                    {runningId === incident.id
                      ? 'Executando...'
                      : incident.diagnosisCount > 0
                        ? 'Diagnosticar Novamente'
                        : 'Executar Diagnóstico'}
                  </button>
                  {incident.diagnosisCount > 0 && (
                    <button
                      type="button"
                      onClick={() => navigate(`/incidents/${incident.id}/diagnosis`)}
                      className="rounded border border-teal-700 px-3 py-1.5 text-sm font-medium text-teal-800 hover:bg-teal-50"
                    >
                      Ver Diagnóstico
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => navigate(`/incidents/${incident.id}`)}
                    className="rounded border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Ver Detalhes
                  </button>
                </div>
              </li>
            ))}
          </ul>
          {totalPages > 1 && (
            <nav aria-label="Paginação" className="mt-4 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => goToPage(query.page - 1)}
                disabled={fetching || query.page <= 1}
                className={PAGER_BUTTON_CLASS}
              >
                Anterior
              </button>
              <span className="text-sm text-slate-600">
                Página {pagination.page} de {totalPages}
              </span>
              <button
                type="button"
                onClick={() => goToPage(query.page + 1)}
                disabled={fetching || query.page >= totalPages}
                className={PAGER_BUTTON_CLASS}
              >
                Próxima
              </button>
            </nav>
          )}
        </>
      )}
    </section>
  );
}
