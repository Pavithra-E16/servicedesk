import { useState } from 'react';
import { useAsync } from '../hooks/useAsync';
import { errorMessage } from '../services/apiClient';
import { exportExcel, exportPdf } from '../utils/exportTable';
import { Button } from './Button';
import { Pagination } from './Pagination';
import { SearchBox, SearchFilter } from './SearchFilter';
import { SidebarIcon } from './SidebarIcon';
import { EmptyState, ErrorState } from './States';
import { toast } from './ToastNotification';

const MAX_ROWS = 5000;

/*
 * Column: { field, headerName, width, minWidth, flex, type: 'number', sortable,
 *           valueGetter(value, row), valueFormatter(value), renderCell({ row }) }
 */

/** The text a column shows, used for display, searching and exporting. */
function cellValue(column, row) {
  let value = column.valueGetter ? column.valueGetter(row[column.field], row) : row[column.field];
  if (column.valueFormatter) value = column.valueFormatter(value);
  return typeof value === 'number' ? value : value == null ? '' : String(value);
}
const dataColumns = (columns) => columns.filter((c) => c.field !== 'actions' && c.headerName);
const toExport = (title, columns, rows) => ({
  title,
  headers: dataColumns(columns).map((c) => c.headerName),
  rows: rows.map((r) => dataColumns(columns).map((c) => cellValue(c, r))),
});
const matching = (columns, rows, text) => {
  const needle = text.trim().toLowerCase();
  return needle ? rows.filter((r) => dataColumns(columns).some((c) => String(cellValue(c, r)).toLowerCase().includes(needle))) : rows;
};

function Grid({ columns, rows, getRowId = (r) => r.id, onRowClick, loading, emptyMessage = 'Nothing to show', sort, onSort }) {
  const cellClass = (c) => `${c.type === 'number' ? 'is-number' : ''} ${c.field === 'actions' ? 'is-actions' : ''}`;
  const next = (field) => (sort?.field !== field ? { field, dir: 'asc' } : sort.dir === 'asc' ? { field, dir: 'desc' } : null);
  return (
    <div className="table-scroll">
      <table className="data-table" aria-busy={loading || undefined}>
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c.field} className={cellClass(c)} style={{ width: c.width, minWidth: c.minWidth ?? c.width }}
                aria-sort={sort?.field === c.field ? (sort.dir === 'asc' ? 'ascending' : 'descending') : undefined}>
                {onSort && c.sortable === true ? (
                  <button type="button" onClick={() => onSort(next(c.field))}>
                    {c.headerName}
                    <span aria-hidden="true">{sort?.field === c.field ? (sort.dir === 'asc' ? ' ▲' : ' ▼') : ' ↕'}</span>
                  </button>
                ) : c.headerName}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {loading
            ? [0, 1, 2, 3, 4].map((n) => (
                <tr key={n}>{columns.map((c) => <td key={c.field}><div className="skeleton cell-skeleton" /></td>)}</tr>
              ))
            : rows.map((row) => (
                <tr key={getRowId(row)} className={onRowClick ? 'is-clickable' : undefined} tabIndex={onRowClick ? 0 : undefined}
                  onClick={onRowClick && (() => onRowClick(row))}
                  onKeyDown={onRowClick && ((e) => e.key === 'Enter' && e.target === e.currentTarget && onRowClick(row))}>
                  {columns.map((c) => (
                    <td key={c.field} className={cellClass(c)} onClick={c.field === 'actions' ? (e) => e.stopPropagation() : undefined}>
                      {c.renderCell ? c.renderCell({ row }) : cellValue(c, row)}
                    </td>
                  ))}
                </tr>
              ))}
        </tbody>
      </table>
      {!loading && rows.length === 0 && <EmptyState message={emptyMessage} />}
    </div>
  );
}

function ExportButtons({ data, excel }) {
  const [busy, setBusy] = useState(false);
  const run = async (action) => {
    setBusy(true);
    try { await action(); } catch (e) { toast.error(errorMessage(e)); } finally { setBusy(false); }
  };
  return (
    <>
      <Button className="btn-sm" icon={<SidebarIcon name="excel" size={15} />} disabled={busy} onClick={() => run(excel ?? (async () => exportExcel(await data())))}>Excel</Button>
      <Button className="btn-sm btn-pdf" icon={<SidebarIcon name="pdf" size={15} />} disabled={busy} onClick={() => run(async () => exportPdf(await data()))}>PDF</Button>
    </>
  );
}

/** All rows already in memory. `compact` drops the toolbar and pagination, for dashboard widgets. */
export function DataTable({ rows, compact, columns, exportName, actions, filters, ...grid }) {
  const [text, setText] = useState('');
  const [size, setSize] = useState(10);
  const [wanted, setPage] = useState(0);
  if (compact) {
    return <div className="card table-card"><Grid columns={columns} rows={rows} {...grid} /></div>;
  }
  const found = matching(columns, rows, text);
  const page = Math.min(wanted, Math.max(0, Math.ceil(found.length / size) - 1));
  return (
    <div className="card table-card">
      <SearchFilter filters={filters} search={<SearchBox value={text} onChange={(v) => { setText(v); setPage(0); }} />}
        buttons={<>
          {exportName && <ExportButtons data={async () => toExport(exportName, columns, found)} />}
          {actions}
        </>} />
      <Grid columns={columns} rows={found.slice(page * size, (page + 1) * size)} {...grid} />
      <Pagination page={page} size={size} total={found.length} onPage={setPage} onSize={(s) => { setSize(s); setPage(0); }} />
    </div>
  );
}

/** Reads every page. Refuses, rather than silently truncating, when there are too many rows. */
export async function loadAll(load, sort) {
  const rows = [];
  for (let page = 0; ; page++) {
    const result = await load({ page, size: 100, sort });
    if (result.totalElements > MAX_ROWS) throw new Error(`More than ${MAX_ROWS} rows. Narrow the filters first.`);
    rows.push(...result.content);
    if (page + 1 >= result.totalPages) return rows;
  }
}

/**
 * Server-side pagination and sorting; only columns marked sortable: true can be sorted. Pass `search`
 * when the endpoint can search. Otherwise typing loads all rows and filters them here. `excel` is a
 * server-generated file, used when no browser-side search is active.
 */
export function ServerTable({ load, queryKey, initialSort, search, searchPlaceholder, excel, columns, exportName, actions, filters, ...grid }) {
  const [localText, setLocalText] = useState('');
  const [size, setSize] = useState(10);
  const [pageState, setPageState] = useState({ page: 0, key: '' });
  const [sort, setSort] = useState(initialSort ? { field: initialSort.field, dir: initialSort.sort } : null);
  const sortParam = sort ? `${sort.field},${sort.dir}` : undefined;
  const local = !search && localText.trim() !== '';
  const key = `${queryKey}|${localText}`;
  // A new search or filter starts again at page one, including when it returns to an earlier value.
  if (pageState.key !== key) setPageState({ page: 0, key });
  const page = pageState.key === key ? pageState.page : 0;
  const state = useAsync(async () => {
    if (!local) return load({ page, size, sort: sortParam });
    const found = matching(columns, await loadAll(load, sortParam), localText);
    return { content: found.slice(page * size, (page + 1) * size), totalElements: found.length };
  }, [queryKey, localText, page, size, sortParam]);
  const exportData = async () => {
    const rows = await loadAll(load, sortParam);
    return toExport(exportName, columns, local ? matching(columns, rows, localText) : rows);
  };
  return (
    <div className="card table-card">
      <SearchFilter filters={filters}
        search={<SearchBox placeholder={searchPlaceholder} value={search?.value ?? localText} onChange={search?.onChange ?? setLocalText} />}
        buttons={<>
          {exportName && <ExportButtons data={exportData} excel={local ? undefined : excel} />}
          {actions}
        </>} />
      {state.error ? (
        <div className="card-body"><ErrorState message={state.error} onRetry={state.reload} /></div>
      ) : (
        <Grid columns={columns} rows={state.data?.content ?? []} loading={state.loading} sort={sort} onSort={setSort} {...grid} />
      )}
      <Pagination page={page} size={size} total={state.data?.totalElements ?? 0}
        onPage={(p) => setPageState({ page: p, key })} onSize={(s) => { setSize(s); setPageState({ page: 0, key }); }} />
    </div>
  );
}
