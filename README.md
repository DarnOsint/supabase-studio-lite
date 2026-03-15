# 🗄️ Supabase Studio Lite

> Lightweight web UI for browsing and editing Supabase/PostgreSQL tables — no installation needed, runs entirely in your browser.

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![React](https://img.shields.io/badge/React-18-blue.svg)](https://react.dev)
[![Vite](https://img.shields.io/badge/Vite-5-purple.svg)](https://vitejs.dev)
[![Tailwind](https://img.shields.io/badge/Tailwind-3-cyan.svg)](https://tailwindcss.com)

---

## ✨ Features

- **Table browser** — see all tables in your Supabase project with search
- **Row editor** — double-click any cell to edit inline, with immediate save
- **Row deletion** — delete rows with confirmation
- **Pagination** — navigate large tables with 50-row pages
- **SQL Runner** — run SELECT queries directly against your database
- **CSV export** — export any table or query result to CSV
- **Environment variables** — credentials stored only in localStorage
- **Connection management** — connect/disconnect anytime

---

## 🚀 Getting Started

```bash
git clone https://github.com/DarnOsint/supabase-studio-lite.git
cd supabase-studio-lite
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173), then enter your Supabase URL and API key.

### Build for production

```bash
npm run build
npm run preview
```

---

## 🔑 Connecting to Supabase

1. Go to your Supabase project dashboard
2. Navigate to **Settings → API**
3. Copy your **Project URL** and **service_role key** (or anon key with RLS disabled)
4. Paste into Supabase Studio Lite and click **Connect**

> ⚠️ Your credentials are stored only in your browser's localStorage and never sent anywhere except directly to your Supabase project.

---

## 📊 Table Editor

- **Browse** — paginated table view with 50 rows per page
- **Edit** — double-click any cell to edit inline (auto-saves on blur or Enter)
- **Delete** — hover over a row and click ✕ to delete
- **Export** — click "Export CSV" to download the current page as CSV
- **Refresh** — click ↺ to reload data

---

## 🔍 SQL Runner

Run SQL queries directly:
```sql
SELECT * FROM users WHERE email LIKE '%@example.com' LIMIT 20;
```

Supports:
- Simple `SELECT * FROM <table> LIMIT <n>` natively via Supabase JS client
- Complex queries via a custom `execute_sql` RPC function (see docs)

Press **Ctrl+Enter** to run the current query.

---

## 📁 Project Structure

```
supabase-studio-lite/
├── src/
│   ├── components/
│   │   ├── TableBrowser.jsx  # Table list sidebar
│   │   ├── TableEditor.jsx   # Row viewer/editor
│   │   └── SqlRunner.jsx     # SQL query runner
│   ├── App.jsx               # Main app + connection manager
│   ├── main.jsx
│   └── index.css
├── index.html
├── vite.config.js
├── tailwind.config.js
└── package.json
```

---

## 📝 License

MIT — see [LICENSE](LICENSE)

---

## 💖 Support This Project

If this tool helped you, please consider donating to support continued development:

- **Solana (SOL):** `DScse4Skd1JpW3sc7RrdMeJdZVkUpXw6X98B28Uv9Gmp`
- **Bitcoin (BTC):** `bc1pzwa89e05x3ym25729tdduc0t77ktpe2xf24mwlw6ryamx3dz6v9q478eul`

Every satoshi and lamport counts. Thank you! 🙏
