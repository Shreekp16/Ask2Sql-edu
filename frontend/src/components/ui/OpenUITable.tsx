import React, { useMemo, useState } from 'react';
import { CellContext, ColumnDef, flexRender, getCoreRowModel, getPaginationRowModel, getSortedRowModel, useReactTable } from '@tanstack/react-table';
import { ArrowDown, ArrowUp, Search } from 'lucide-react';

export type TableColumn = {
  type: 'Column';
  props: {
    field: string;
    header: string;
  };
};

const humanize = (text: string) => {
  const spaced = text.replace(/_/g, ' ').trim();
  return spaced ? spaced.charAt(0).toUpperCase() + spaced.slice(1) : text;
};

export type OpenUITableProps = {
  columns: TableColumn[];
  data: Record<string, any>[];
};

const OpenUITable: React.FC<OpenUITableProps> = ({ columns, data }) => {
  const [search, setSearch] = useState('');

  const filteredData = useMemo(() => {
    if (!search.trim()) {
      return data;
    }
    const lower = search.toLowerCase();
    return data.filter((row) => Object.values(row).some((value) => String(value).toLowerCase().includes(lower)));
  }, [data, search]);

  const fields = useMemo<ColumnDef<Record<string, any>>[]>(() => {
    return columns.map((column) => ({
      header: humanize(column.props.header),
      accessorKey: column.props.field,
      cell: (info: CellContext<Record<string, any>, unknown>) => String(info.getValue() ?? '')
    }));
  }, [columns]);

  const table = useReactTable({
    data: filteredData,
    columns: fields,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageIndex: 0, pageSize: 10 } }
  });

  const pageStart = table.getState().pagination.pageIndex * table.getState().pagination.pageSize;
  const shown = table.getRowModel().rows.length;

  return (
    <div className="grid gap-4">
      <label className="relative block max-w-xs">
        <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search rows"
          aria-label="Search rows"
          className="w-full rounded-xl border border-line bg-page py-2 pl-9 pr-3 text-sm text-ink placeholder:text-muted focus:border-brand focus:outline-none"
        />
      </label>

      <div className="overflow-x-auto">
        <table className="min-w-full text-left text-sm">
          <thead>
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id} className="border-b border-line">
                {headerGroup.headers.map((header) => {
                  const sorted = header.column.getIsSorted();
                  return (
                    <th key={header.id} className="py-2.5 pr-4 font-medium text-muted" aria-sort={sorted === 'asc' ? 'ascending' : sorted === 'desc' ? 'descending' : 'none'}>
                      {header.isPlaceholder ? null : (
                        <button type="button" className="inline-flex items-center gap-1.5 hover:text-ink" onClick={header.column.getToggleSortingHandler()}>
                          {flexRender(header.column.columnDef.header, header.getContext())}
                          {sorted === 'asc' ? <ArrowUp size={13} /> : sorted === 'desc' ? <ArrowDown size={13} /> : null}
                        </button>
                      )}
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.map((row) => (
              <tr key={row.id} className="border-b border-line last:border-b-0 hover:bg-brand-soft/60">
                {row.getVisibleCells().map((cell) => (
                  <td key={cell.id} className="py-3 pr-4 tabular-nums text-ink">
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))}
            {shown === 0 && (
              <tr>
                <td colSpan={columns.length || 1} className="py-8 text-center text-muted">
                  No rows match “{search}”.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted">
        <span>
          {shown === 0 ? '0 rows' : `Rows ${pageStart + 1}–${pageStart + shown} of ${filteredData.length}`}
        </span>
        {table.getPageCount() > 1 && (
          <div className="flex gap-2">
            <button
              className="rounded-lg border border-line px-3 py-1.5 text-ink transition hover:bg-brand-soft disabled:opacity-40 disabled:hover:bg-transparent"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
            >
              Previous
            </button>
            <button
              className="rounded-lg border border-line px-3 py-1.5 text-ink transition hover:bg-brand-soft disabled:opacity-40 disabled:hover:bg-transparent"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
            >
              Next
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default OpenUITable;
