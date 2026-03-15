import React, { useState, useEffect, useCallback } from 'react';

function exportCsv(columns, rows, tableName) {
  const header = columns.join(',');
  const body = rows.map((row) =>
    columns.map((col) => {
      const val = row[col];
      if (val === null || val === undefined) return '';
      const str = String(val);
      return str.includes(',') || str.includes('"') || str.includes('\n')
        ? `"${str.replace(/"/g, '""')}"`
        : str;
    }).join(',')
  ).join('\n');
  const blob = new Blob([header + '\n' + body], { type: 'text/csv' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `${tableName}.csv`;
  a.click();
}

export default function TableEditor({ client, tableName }) {
  const [rows, setRows]       = useState([]);
  const [columns, setColumns] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState(null);
  const [page, setPage]       = useState(0);
  const [total, setTotal]     = useState(0);
  const [editingCell, setEditingCell] = useState(null);
  const [editValue, setEditValue]     = useState('');
  const [search, setSearch]   = useState('');
  const PAGE_SIZE = 50;

  const fetchData = useCallback(async () => {
    if (!client || !tableName) return;
    setLoading(true);
    setError(null);
    try {
      let query = client
        .from(tableName)
        .select('*', { count: 'exact' })
        .range(page * PAGE_SIZE, (page + 1) * PAGE_SIZE - 1);

      const { data, error: err, count } = await query;
      if (err) throw err;

      setRows(data || []);
      setTotal(count || 0);
      if (data?.length) setColumns(Object.keys(data[0]));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [client, tableName, page]);

  useEffect(() => {
    setPage(0);
    setRows([]);
    setColumns([]);
  }, [tableName]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const saveCell = async (rowData, col, value) => {
    // Find primary key (assume first column named 'id')
    const pkCol = columns.includes('id') ? 'id' : columns[0];
    const pkVal = rowData[pkCol];

    try {
      const { error: err } = await client
        .from(tableName)
        .update({ [col]: value === '' ? null : value })
        .eq(pkCol, pkVal);
      if (err) throw err;
      setRows((prev) => prev.map((r) => r[pkCol] === pkVal ? { ...r, [col]: value || null } : r));
    } catch (err) {
      alert(`Update failed: ${err.message}`);
    }
    setEditingCell(null);
  };

  const deleteRow = async (row) => {
    const pkCol = columns.includes('id') ? 'id' : columns[0];
    if (!confirm(`Delete row where ${pkCol} = ${row[pkCol]}?`)) return;
    const { error: err } = await client.from(tableName).delete().eq(pkCol, row[pkCol]);
    if (err) { alert(err.message); return; }
    setRows((prev) => prev.filter((r) => r[pkCol] !== row[pkCol]));
  };

  if (!tableName) {
    return (
      <div className="flex-1 flex items-center justify-center text-gray-600">
        <div className="text-center">
          <div className="text-4xl mb-3">📋</div>
          <div className="text-sm">Select a table from the sidebar</div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col flex-1 overflow-hidden">
      {/* Toolbar */}
      <div className="flex items-center gap-3 px-4 py-2 bg-gray-900 border-b border-gray-800 flex-shrink-0">
        <span className="text-sm font-bold text-gray-200">{tableName}</span>
        <span className="text-xs text-gray-500">{total.toLocaleString()} rows</span>
        <div className="flex-1" />
        <button onClick={fetchData} className="text-xs text-gray-400 hover:text-green-400 px-2 py-1 rounded hover:bg-gray-800">↺ Refresh</button>
        <button
          onClick={() => columns.length && exportCsv(columns, rows, tableName)}
          className="text-xs text-gray-400 hover:text-green-400 px-2 py-1 rounded hover:bg-gray-800"
        >
          ↓ Export CSV
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="mx-4 mt-2 bg-red-900/30 border border-red-700 rounded p-2 text-xs text-red-300">{error}</div>
      )}

      {/* Table */}
      <div className="flex-1 overflow-auto">
        {loading ? (
          <div className="flex items-center justify-center h-32 text-gray-500 text-sm">Loading...</div>
        ) : (
          <table className="w-full text-xs border-collapse">
            <thead className="sticky top-0 bg-gray-900 z-10">
              <tr>
                {columns.map((col) => (
                  <th key={col} className="text-left px-3 py-2 text-gray-400 font-medium border-b border-gray-800 whitespace-nowrap">
                    {col}
                  </th>
                ))}
                <th className="px-3 py-2 border-b border-gray-800 w-8"></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, ri) => (
                <tr key={ri} className="border-b border-gray-800/50 hover:bg-gray-900/50 group">
                  {columns.map((col) => {
                    const cellKey = `${ri}-${col}`;
                    const isEditing = editingCell === cellKey;
                    const val = row[col];
                    const display = val === null ? <span className="text-gray-600">null</span>
                                  : val === true  ? <span className="text-green-400">true</span>
                                  : val === false ? <span className="text-red-400">false</span>
                                  : typeof val === 'object' ? <span className="text-blue-300">{JSON.stringify(val)}</span>
                                  : String(val);
                    return (
                      <td
                        key={col}
                        className="px-3 py-1.5 text-gray-300 max-w-xs cursor-pointer hover:bg-gray-800 transition-colors"
                        onDoubleClick={() => {
                          setEditingCell(cellKey);
                          setEditValue(val === null ? '' : String(val));
                        }}
                      >
                        {isEditing ? (
                          <input
                            autoFocus
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                            onBlur={() => saveCell(row, col, editValue)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') saveCell(row, col, editValue);
                              if (e.key === 'Escape') setEditingCell(null);
                            }}
                            className="bg-gray-700 border border-green-500 rounded px-1 py-0.5 w-full focus:outline-none"
                          />
                        ) : (
                          <span className="truncate block max-w-xs">{display}</span>
                        )}
                      </td>
                    );
                  })}
                  <td className="px-2 py-1">
                    <button
                      onClick={() => deleteRow(row)}
                      className="text-gray-700 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity text-xs"
                    >✕</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination */}
      {total > PAGE_SIZE && (
        <div className="flex items-center justify-between px-4 py-2 bg-gray-900 border-t border-gray-800 text-xs text-gray-500 flex-shrink-0">
          <span>Page {page + 1} of {Math.ceil(total / PAGE_SIZE)}</span>
          <div className="flex gap-2">
            <button disabled={page === 0} onClick={() => setPage(p => p - 1)} className="px-2 py-1 rounded bg-gray-800 disabled:opacity-40 hover:bg-gray-700">← Prev</button>
            <button disabled={(page + 1) * PAGE_SIZE >= total} onClick={() => setPage(p => p + 1)} className="px-2 py-1 rounded bg-gray-800 disabled:opacity-40 hover:bg-gray-700">Next →</button>
          </div>
        </div>
      )}
    </div>
  );
}
