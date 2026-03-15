import React, { useState } from 'react';

const SAMPLE_QUERIES = [
  'SELECT * FROM users LIMIT 10;',
  'SELECT table_name FROM information_schema.tables WHERE table_schema = \'public\';',
  'SELECT COUNT(*) FROM users;',
];

export default function SqlRunner({ client }) {
  const [sql, setSql]       = useState('SELECT * FROM users LIMIT 10;');
  const [result, setResult] = useState(null);
  const [error, setError]   = useState(null);
  const [loading, setLoading] = useState(false);
  const [elapsed, setElapsed] = useState(null);

  const run = async () => {
    if (!sql.trim()) return;
    setLoading(true);
    setError(null);
    setResult(null);
    const start = Date.now();
    try {
      // Use Supabase rpc for raw SQL (requires pg_net or a custom function)
      // Fall back to parsing simple SELECT statements
      const { data, error: err } = await client.rpc('execute_sql', { query: sql }).catch(() => ({ data: null, error: true }));

      if (err || data === null) {
        // Try direct table query if it's a simple SELECT
        const match = sql.trim().match(/^SELECT\s+\*\s+FROM\s+(\w+)/i);
        if (match) {
          const tableName = match[1];
          const limitMatch = sql.match(/LIMIT\s+(\d+)/i);
          const limit = limitMatch ? parseInt(limitMatch[1]) : 100;
          const { data: tableData, error: tableErr } = await client.from(tableName).select('*').limit(limit);
          if (tableErr) throw tableErr;
          setResult(tableData || []);
        } else {
          setError('Complex SQL requires a custom execute_sql RPC function.\nSimple SELECT * FROM <table> LIMIT <n> queries work natively.');
        }
      } else {
        setResult(Array.isArray(data) ? data : [data]);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setElapsed(Date.now() - start);
      setLoading(false);
    }
  };

  const exportCsv = () => {
    if (!result?.length) return;
    const cols = Object.keys(result[0]);
    const csv = [cols.join(','), ...result.map((r) => cols.map((c) => String(r[c] ?? '')).join(','))].join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = 'query-result.csv';
    a.click();
  };

  const columns = result?.length ? Object.keys(result[0]) : [];

  return (
    <div className="flex flex-col flex-1 overflow-hidden">
      {/* SQL Editor */}
      <div className="flex flex-col border-b border-gray-800 bg-gray-900 p-3 gap-2 flex-shrink-0">
        <div className="flex items-center justify-between">
          <span className="text-xs text-gray-400 font-medium">SQL Query</span>
          <div className="flex gap-2">
            {SAMPLE_QUERIES.map((q, i) => (
              <button
                key={i}
                onClick={() => setSql(q)}
                className="text-xs text-gray-600 hover:text-gray-400 transition-colors truncate max-w-24"
                title={q}
              >
                Sample {i + 1}
              </button>
            ))}
          </div>
        </div>
        <textarea
          value={sql}
          onChange={(e) => setSql(e.target.value)}
          onKeyDown={(e) => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') run(); }}
          rows={5}
          className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm font-mono focus:outline-none focus:border-green-500 text-gray-200 resize-y"
          placeholder="SELECT * FROM users LIMIT 10;"
          spellCheck={false}
        />
        <div className="flex items-center gap-2">
          <button
            onClick={run}
            disabled={loading}
            className="bg-green-600 hover:bg-green-500 disabled:opacity-50 text-white px-4 py-1.5 rounded text-sm font-bold transition-colors"
          >
            {loading ? 'Running...' : '▶ Run (Ctrl+Enter)'}
          </button>
          {result !== null && (
            <>
              <span className="text-xs text-gray-500">{result.length} rows in {elapsed}ms</span>
              <button onClick={exportCsv} className="text-xs text-gray-400 hover:text-green-400 ml-auto">↓ Export CSV</button>
            </>
          )}
        </div>
      </div>

      {/* Results */}
      <div className="flex-1 overflow-auto">
        {error && (
          <div className="m-4 bg-red-900/30 border border-red-700 rounded p-3 text-red-300 text-sm whitespace-pre-wrap font-mono">{error}</div>
        )}
        {!loading && result !== null && !error && (
          !result.length ? (
            <div className="flex items-center justify-center h-32 text-gray-500 text-sm">Query returned 0 rows</div>
          ) : (
            <table className="w-full text-xs border-collapse">
              <thead className="sticky top-0 bg-gray-900">
                <tr>
                  {columns.map((col) => (
                    <th key={col} className="text-left px-3 py-2 text-gray-400 font-medium border-b border-gray-800 whitespace-nowrap">
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {result.map((row, i) => (
                  <tr key={i} className="border-b border-gray-800/50 hover:bg-gray-900/50">
                    {columns.map((col) => (
                      <td key={col} className="px-3 py-1.5 text-gray-300 max-w-xs truncate">
                        {row[col] === null ? <span className="text-gray-600">null</span>
                        : typeof row[col] === 'object' ? JSON.stringify(row[col])
                        : String(row[col])}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          )
        )}
        {!loading && result === null && !error && (
          <div className="flex items-center justify-center h-32 text-gray-600 text-sm">Run a query to see results</div>
        )}
      </div>
    </div>
  );
}
