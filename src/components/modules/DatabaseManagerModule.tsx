import { useCallback, useEffect, useState } from 'react';
import { Database, Download, Loader2, Play, Plus, RefreshCw, Trash2 } from 'lucide-react';
import type { CapabilitiesResponse } from '../../types/studio';
import { safeFetchJson } from '../../utils/safeApi';
import {
  clearAllWorkspaceData,
  exportWorkspaceSnapshot,
  loadChatHistory,
  loadMediaLog,
  loadSearchHistory,
  loadUserProfile,
} from '../../utils/studioStorage';

interface DatabaseManagerModuleProps {
  capabilities: CapabilitiesResponse | null;
}

interface SqlNoteRow {
  id: string;
  title: string;
  category: string;
  created_at: string;
}

interface DbOverview {
  engine: string;
  dbFile: string;
  totalRecords: number;
  counts: Record<string, number>;
}

const NOTES_STORAGE_KEY = 'buildsmart_local_sql_notes_v1';

type TableName =
  | 'notes'
  | 'websites'
  | 'chat_messages'
  | 'search_history'
  | 'media_metadata'
  | 'game_scores'
  | 'users';

function loadFallbackNotes(): SqlNoteRow[] {
  try {
    const raw = localStorage.getItem(NOTES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Array<{
      id: string;
      title: string;
      category: string;
      createdAt?: string;
      created_at?: string;
    }>;
    return parsed.map((n) => ({
      id: n.id,
      title: n.title,
      category: n.category,
      created_at: n.created_at || n.createdAt || new Date().toISOString(),
    }));
  } catch {
    return [];
  }
}

export function DatabaseManagerModule({ capabilities }: DatabaseManagerModuleProps) {
  const [selectedTable, setSelectedTable] = useState<TableName>('notes');
  const [sqlInput, setSqlInput] = useState('SELECT * FROM notes LIMIT 15;');
  const [overview, setOverview] = useState<DbOverview | null>(null);
  const [notes, setNotes] = useState<SqlNoteRow[]>([]);
  const [queryRows, setQueryRows] = useState<Array<Record<string, unknown>>>([]);
  const [queryTable, setQueryTable] = useState<string>('notes');
  const [queryError, setQueryError] = useState<string | null>(null);
  const [isQuerying, setIsQuerying] = useState(false);
  const [serverMode, setServerMode] = useState(true);

  const [newNoteTitle, setNewNoteTitle] = useState('');
  const [newNoteCat, setNewNoteCat] = useState('Project');

  const runServerQuery = useCallback(
    async (sqlText: string) => {
      setIsQuerying(true);
      setQueryError(null);
      const res = await safeFetchJson<{
        table?: string;
        rows?: Array<Record<string, unknown>>;
        error?: string;
      }>('/api/db/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        timeoutMs: 8000,
        body: JSON.stringify({ sql: sqlText }),
      });

      setIsQuerying(false);

      if (res.ok && res.data && Array.isArray(res.data.rows)) {
        setServerMode(true);
        setQueryTable(res.data.table || selectedTable);
        setQueryRows(res.data.rows);
        return;
      }

      if (!res.networkOrHtmlError) {
        setQueryError(res.error || 'Could not run SQL query.');
        return;
      }

      // Offline / static host fallback
      setServerMode(false);
      const fallbackNotes = loadFallbackNotes();
      const chats = loadChatHistory();
      const searches = loadSearchHistory();
      const media = loadMediaLog();
      const profile = loadUserProfile();

      if (sqlText.toLowerCase().includes('chat_messages')) {
        setQueryTable('chat_messages');
        setQueryRows(chats.map((c) => ({ id: c.id, role: c.role, text: c.text.slice(0, 80) })));
      } else if (sqlText.toLowerCase().includes('search_history')) {
        setQueryTable('search_history');
        setQueryRows(searches.map((s) => ({ id: s.id, mode: s.mode, query: s.query })));
      } else if (sqlText.toLowerCase().includes('media_metadata')) {
        setQueryTable('media_metadata');
        setQueryRows(media.map((m) => ({ id: m.id, kind: m.kind, title: m.title, model: m.model })));
      } else if (sqlText.toLowerCase().includes('users')) {
        setQueryTable('users');
        setQueryRows([
          {
            display_name: profile.displayName,
            email: profile.email,
            role: profile.role,
            organization: profile.organization,
          },
        ]);
      } else {
        setQueryTable('notes');
        setQueryRows(fallbackNotes as unknown as Array<Record<string, unknown>>);
      }
    },
    [selectedTable]
  );

  const loadDashboardData = useCallback(async () => {
    const [ovRes, notesRes] = await Promise.all([
      safeFetchJson<DbOverview>('/api/db/overview', { timeoutMs: 7000 }),
      safeFetchJson<{ notes?: SqlNoteRow[] }>('/api/db/notes', { timeoutMs: 7000 }),
    ]);

    if (ovRes.ok && ovRes.data) {
      setServerMode(true);
      setOverview(ovRes.data);
    }
    if (notesRes.ok && notesRes.data?.notes) {
      setNotes(notesRes.data.notes);
    } else if (notesRes.networkOrHtmlError) {
      setServerMode(false);
      setNotes(loadFallbackNotes());
    }
  }, []);

  useEffect(() => {
    void loadDashboardData();
    void runServerQuery('SELECT * FROM notes LIMIT 15;');
  }, [loadDashboardData, runServerQuery]);

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = newNoteTitle.trim();
    if (!title) return;

    const res = await safeFetchJson<{ note?: SqlNoteRow }>('/api/db/notes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      timeoutMs: 8000,
      body: JSON.stringify({ title, category: newNoteCat }),
    });

    if (res.ok && res.data?.note) {
      setNewNoteTitle('');
      await loadDashboardData();
      if (selectedTable === 'notes') {
        await runServerQuery(sqlInput);
      }
      return;
    }

    const fallbackItem: SqlNoteRow = {
      id: `note-${Date.now()}`,
      title,
      category: newNoteCat,
      created_at: new Date().toISOString(),
    };
    const next = [fallbackItem, ...notes];
    setNotes(next);
    try {
      localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    setNewNoteTitle('');
  };

  const handleDeleteNote = async (id: string) => {
    const res = await safeFetchJson(`/api/db/notes/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      timeoutMs: 8000,
    });

    if (res.ok) {
      await loadDashboardData();
      if (selectedTable === 'notes') {
        await runServerQuery(sqlInput);
      }
      return;
    }

    const next = notes.filter((n) => n.id !== id);
    setNotes(next);
    try {
      localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const handleSelectTable = (t: TableName) => {
    setSelectedTable(t);
    const nextSql = `SELECT * FROM ${t} LIMIT 15;`;
    setSqlInput(nextSql);
    void runServerQuery(nextSql);
  };

  const handleExportJson = async () => {
    const res = await safeFetchJson<Record<string, unknown>>('/api/db/export', { timeoutMs: 8000 });
    const snapshot = res.ok && res.data ? res.data : { ...exportWorkspaceSnapshot(), notes };
    const blob = new Blob([JSON.stringify(snapshot, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `buildsmart-sql-backup-${Date.now()}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleExportCsv = () => {
    if (queryRows.length === 0) return;
    const headers = Object.keys(queryRows[0]);
    const csvLines = [
      headers.join(','),
      ...queryRows.map((r) =>
        headers.map((h) => `"${String(r[h] ?? '').replace(/"/g, '""')}"`).join(',')
      ),
    ];
    const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${queryTable}-${Date.now()}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleResetHistory = async () => {
    await safeFetchJson('/api/db/reset', { method: 'DELETE', timeoutMs: 8000 });
    clearAllWorkspaceData();
    await loadDashboardData();
    await runServerQuery(sqlInput);
  };

  return (
    <div className="space-y-6">
      {/* Top SQLite Server Overview */}
      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1228]">
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
            <Database className="h-4 w-4" aria-hidden="true" />
            <span>Database Engine</span>
          </div>
          <div className="mt-2 font-display text-lg font-bold text-slate-900 dark:text-white">
            {serverMode ? 'Node.js SQLite (Server)' : 'Browser Fallback Store'}
          </div>
          <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            {overview?.engine ||
              capabilities?.storageEngine ||
              'Parameterized SQL storage with zero Cloud Billing.'}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1228]">
          <div className="flex items-center gap-2 text-xs font-semibold text-indigo-600 dark:text-indigo-300">
            <Database className="h-4 w-4" aria-hidden="true" />
            <span>Persisted SQL Rows</span>
          </div>
          <div className="mt-2 font-display text-lg font-bold text-slate-900 dark:text-white tabular-nums">
            {overview ? overview.totalRecords : notes.length} records
          </div>
          <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            {overview
              ? `${overview.counts.websites ?? 0} websites · ${overview.counts.chat_messages ?? 0} chats · ${overview.counts.notes ?? 0} notes`
              : 'Notes, chats, searches, and media records.'}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1228]">
          <div className="flex items-center gap-2 text-xs font-semibold text-indigo-600 dark:text-indigo-300">
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Portable SQL Backups</span>
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void handleExportJson()}
              className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export JSON</span>
            </button>
            <button
              type="button"
              disabled={queryRows.length === 0}
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-[#070C1D] dark:text-slate-200 cursor-pointer"
            >
              <span>Export CSV</span>
            </button>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Interactive Server SQL Query Explorer */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-7 dark:border-slate-800 dark:bg-[#0B1228]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Parameterized SQL Explorer
            </h3>
            <button
              type="button"
              onClick={() => {
                void loadDashboardData();
                void runServerQuery(sqlInput);
              }}
              aria-label="Refresh database tables"
              className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:text-slate-900 dark:border-slate-700 dark:text-slate-400 cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-3 flex flex-wrap gap-1.5">
            {(
              [
                'notes',
                'websites',
                'chat_messages',
                'search_history',
                'media_metadata',
                'users',
              ] as const
            ).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => handleSelectTable(t)}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold cursor-pointer ${
                  selectedTable === t
                    ? 'bg-indigo-600 text-white'
                    : 'border border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-[#070C1D] dark:text-slate-300'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void runServerQuery(sqlInput);
            }}
            className="mt-3 flex gap-2"
          >
            <input
              type="text"
              value={sqlInput}
              onChange={(e) => setSqlInput(e.target.value)}
              className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-slate-950 px-3 py-2 font-code text-xs text-emerald-300 focus:border-indigo-500 focus:outline-none dark:border-slate-700"
            />
            <button
              type="submit"
              disabled={isQuerying}
              className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50 cursor-pointer"
            >
              {isQuerying ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Play className="h-3.5 w-3.5" />
              )}
              <span>Run SQL</span>
            </button>
          </form>

          {queryError && (
            <div
              role="alert"
              className="mt-3 rounded-xl border border-amber-300 bg-amber-50 p-2.5 text-xs text-amber-900 dark:border-amber-500/35 dark:bg-amber-950/30 dark:text-amber-200"
            >
              {queryError}
            </div>
          )}

          <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
            {queryRows.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                No rows in <code className="font-code">{queryTable}</code> match this query yet.
              </div>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 text-[11px] uppercase text-slate-600 dark:bg-[#070C1D] dark:text-slate-400">
                  <tr>
                    {Object.keys(queryRows[0]).map((col) => (
                      <th key={col} className="px-3 py-2 font-semibold">
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {queryRows.map((row, idx) => (
                    <tr key={idx} className="bg-white dark:bg-[#0B1228]">
                      {Object.values(row).map((val, cIdx) => (
                        <td
                          key={cIdx}
                          className="max-w-[220px] truncate px-3 py-2 text-slate-700 dark:text-slate-200"
                        >
                          {String(val ?? '')}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Right: Structured SQLite Notes CRUD + History Reset */}
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-5 dark:border-slate-800 dark:bg-[#0B1228]">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
            SQLite Records Manager (<code className="font-code text-xs">notes</code>)
          </h3>

          <form onSubmit={(e) => void handleAddNote(e)} className="space-y-2.5">
            <input
              type="text"
              value={newNoteTitle}
              onChange={(e) => setNewNoteTitle(e.target.value)}
              placeholder="Insert a new persistent workspace note..."
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-[#070C1D] dark:text-white"
            />
            <div className="flex gap-2">
              <select
                value={newNoteCat}
                onChange={(e) => setNewNoteCat(e.target.value)}
                className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-[#070C1D] dark:text-white"
              >
                <option>Project</option>
                <option>Task</option>
                <option>Idea</option>
              </select>
              <button
                type="submit"
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Insert Row</span>
              </button>
            </div>
          </form>

          <div className="max-h-52 space-y-2 overflow-y-auto">
            {notes.map((n) => (
              <div
                key={n.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-800 dark:bg-[#070C1D]"
              >
                <div className="min-w-0">
                  <div className="truncate font-semibold text-slate-900 dark:text-white">
                    {n.title}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {n.category}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void handleDeleteNote(n.id)}
                  aria-label="Delete note"
                  className="rounded-lg p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() => void handleResetHistory()}
            className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl border border-rose-300 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-950/30 dark:text-rose-300 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Reset Activity History</span>
          </button>
        </div>
      </div>
    </div>
  );
}
