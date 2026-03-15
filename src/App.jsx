import React, { useState, useEffect, useCallback } from 'react';
import { createClient } from '@supabase/supabase-js';
import TableBrowser from './components/TableBrowser.jsx';
import TableEditor from './components/TableEditor.jsx';
import SqlRunner from './components/SqlRunner.jsx';

const STORAGE_KEY = 'supabase-studio-lite:connection';

export default function App() {
  const [conn, setConn] = useState(() => {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null'); }
    catch { return null; }
  });
  const [client, setClient]       = useState(null);
  const [tables, setTables]       = useState([]);
  const [selectedTable, setSelectedTable] = useState(null);
  const [activeTab, setActiveTab] = useState('tables');
  const [error, setError]         = useState(null);
  const [connecting, setConnecting] = useState(false);

  // Connect form state
  const [url, setUrl]   = useState(conn?.url || '');
  const [key, setKey]   = useState(conn?.key || '');

  const connect = useCallback(async (supabaseUrl, supabaseKey) => {
    setConnecting(true);
    setError(null);
    try {
      const c = createClient(supabaseUrl.trim(), supabaseKey.trim());

      // Fetch table list via information_schema
      const { data, error: err } = await c.rpc('get_tables').catch(() => ({ data: null, error: true }));

      // Fallback: use SQL via rpc or a raw query
      let tableList = [];
      try {
        const { data: schemaData } = await c
          .from('information_schema.tables')
          .select('table_name')
          .eq('table_schema', 'public')
          .eq('table_type', 'BASE TABLE');
        tableList = (schemaData || []).map((r) => r.table_name);
      } catch {
        // Try alternative approach
        const { data: rawData } = await c.rpc('get_schema_tables').catch(() => ({ data: [] }));
        tableList = (rawData || []).map((r) => r.table_name || r.name).filter(Boolean);
      }

      setClient(c);
      setTables(tableList);
      const saved = { url: supabaseUrl.trim(), key: supabaseKey.trim() };
      setConn(saved);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
      if (tableList.length) setSelectedTable(tableList[0]);

    } catch (err) {
      setError(err.message);
    } finally {
      setConnecting(false);
    }
  }, []);

  const disconnect = () => {
    setClient(null);
    setConn(null);
    setTables([]);
    setSelectedTable(null);
    localStorage.removeItem(STORAGE_KEY);
  };

  if (!client) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <div className="text-4xl mb-2">🗄️</div>
            <h1 className="text-2xl font-bold text-white">Supabase Studio Lite</h1>
            <p className="text-gray-500 text-sm mt-1">Lightweight table browser & SQL runner</p>
          </div>

          <div className="bg-gray-900 border border-gray-800 rounded-lg p-6 space-y-4">
            <div>
              <label className="text-xs text-gray-400 block mb-1">Supabase URL</label>
              <input
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://your-project.supabase.co"
                className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-gray-200 focus:outline-none focus:border-green-500 placeholder-gray-600"
              />
            </div>
            <div>
              <label className="text-xs text-gray-400 block mb-1">Anon/Service Key</label>
              <input
                type="password"
                value={key}
                onChange={(e) => setKey(e.target.value)}
                placeholder="eyJ..."
                className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-gray-200 focus:outline-none focus:border-green-500 placeholder-gray-600"
              />
              <p className="text-xs text-gray-600 mt-1">Use your service_role key for full access. Keys are stored in localStorage only.</p>
            </div>

            {error && (
              <div className="bg-red-900/30 border border-red-700 rounded p-3 text-red-300 text-sm">{error}</div>
            )}

            <button
              onClick={() => connect(url, key)}
              disabled={!url || !key || connecting}
              className="w-full bg-green-600 hover:bg-green-500 disabled:opacity-50 text-white font-bold py-2 rounded transition-colors"
            >
              {connecting ? 'Connecting...' : 'Connect'}
            </button>
          </div>

          <div className="mt-4 text-center">
            <a href="https://github.com/DarnOsint/supabase-studio-lite" target="_blank" rel="noreferrer"
              className="text-xs text-gray-600 hover:text-gray-400">
              GitHub
            </a>
            <span className="text-gray-700 mx-2">•</span>
            <span className="text-xs text-gray-700">💖 SOL: DScse4Skd1JpW3sc7RrdMeJdZVkUpXw6X98B28Uv9Gmp</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-gray-950 text-gray-100">
      {/* Header */}
      <header className="flex items-center justify-between px-4 py-2 bg-gray-900 border-b border-gray-800 flex-shrink-0">
        <div className="flex items-center gap-3">
          <span className="text-green-400 font-bold">🗄️ Supabase Studio Lite</span>
          <span className="text-xs text-gray-500 truncate max-w-xs">{conn?.url}</span>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex gap-1">
            {['tables', 'sql'].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-3 py-1 text-xs rounded capitalize transition-colors ${
                  activeTab === tab ? 'bg-gray-700 text-white' : 'text-gray-500 hover:text-gray-300'
                }`}
              >
                {tab === 'sql' ? 'SQL Runner' : 'Table Browser'}
              </button>
            ))}
          </div>
          <button onClick={disconnect} className="text-xs text-gray-500 hover:text-red-400 transition-colors">Disconnect</button>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {activeTab === 'tables' && (
          <>
            {/* Table sidebar */}
            <TableBrowser
              tables={tables}
              selectedTable={selectedTable}
              onSelect={setSelectedTable}
            />
            {/* Table editor */}
            <TableEditor
              client={client}
              tableName={selectedTable}
            />
          </>
        )}
        {activeTab === 'sql' && (
          <SqlRunner client={client} />
        )}
      </div>

      <footer className="text-center py-1 text-xs text-gray-700 border-t border-gray-800">
        💖 Support: SOL: DScse4Skd1JpW3sc7RrdMeJdZVkUpXw6X98B28Uv9Gmp | BTC: bc1pzwa89e05x3ym25729tdduc0t77ktpe2xf24mwlw6ryamx3dz6v9q478eul
      </footer>
    </div>
  );
}
