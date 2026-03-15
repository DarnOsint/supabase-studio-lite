import React, { useState } from 'react';

export default function TableBrowser({ tables, selectedTable, onSelect }) {
  const [search, setSearch] = useState('');
  const filtered = tables.filter((t) => !search || t.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="w-56 flex-shrink-0 flex flex-col bg-gray-900 border-r border-gray-800">
      <div className="p-2 border-b border-gray-800">
        <input
          type="text"
          placeholder="Search tables..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full bg-gray-800 border border-gray-700 rounded px-2 py-1 text-xs focus:outline-none focus:border-green-500 text-gray-300 placeholder-gray-600"
        />
      </div>
      <div className="flex-1 overflow-y-auto">
        <div className="px-2 py-1 text-xs text-gray-500 font-medium uppercase tracking-wider">
          Tables ({filtered.length})
        </div>
        {filtered.map((table) => (
          <button
            key={table}
            onClick={() => onSelect(table)}
            className={`w-full text-left px-3 py-1.5 text-xs transition-colors rounded mx-1 ${
              selectedTable === table
                ? 'bg-green-700/30 text-green-400 font-medium'
                : 'text-gray-400 hover:bg-gray-800 hover:text-gray-200'
            }`}
          >
            📋 {table}
          </button>
        ))}
        {!filtered.length && (
          <div className="text-xs text-gray-600 text-center py-4 px-2">
            {tables.length === 0 ? 'No tables found' : 'No matches'}
          </div>
        )}
      </div>
    </div>
  );
}
