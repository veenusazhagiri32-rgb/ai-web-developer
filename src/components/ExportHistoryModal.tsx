import { useState, useEffect } from 'react';
import { Download, History, RefreshCw, Trash2, X, Check } from 'lucide-react';
import {
  loadExportedHtmlVersions,
  clearExportedHtmlVersions,
  type ExportedHtmlVersion,
} from '../utils/studioStorage';
import type { GeneratedWebsiteData } from '../types/website';
import { getSiteSlug } from '../utils/exportPackage';

interface ExportHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRevert: (siteSnapshot: GeneratedWebsiteData) => void;
}

export function ExportHistoryModal({ isOpen, onClose, onRevert }: ExportHistoryModalProps) {
  const [versions, setVersions] = useState<ExportedHtmlVersion[]>([]);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [successId, setSuccessId] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setVersions(loadExportedHtmlVersions());
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleDownloadItem = async (ver: ExportedHtmlVersion) => {
    if (downloadingId) return;
    setDownloadingId(ver.id);
    try {
      await new Promise((res) => setTimeout(res, 250));
      const blob = new Blob([ver.html], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      const slug = getSiteSlug(ver.brandName || 'website');
      link.href = url;
      link.download = `${slug}-${ver.id.slice(0, 6)}.html`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);

      setSuccessId(ver.id);
      setTimeout(() => setSuccessId(null), 2000);
    } finally {
      setDownloadingId(null);
    }
  };

  const handleClear = () => {
    clearExportedHtmlVersions();
    setVersions([]);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        className="relative w-full max-w-2xl rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-[#0B1228] overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-labelledby="export-history-title"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div className="flex items-center space-x-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
              <History className="h-5 w-5" />
            </div>
            <div>
              <h3 id="export-history-title" className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Exported HTML Versions
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Tracks the last 5 exported HTML versions of your project
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <div className="max-h-[60vh] overflow-y-auto p-6 space-y-4">
          {versions.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center dark:border-slate-800 dark:bg-[#070D20]/50">
              <History className="mx-auto h-10 w-10 text-slate-400 dark:text-slate-600" />
              <h4 className="mt-3 font-display text-sm font-semibold text-slate-800 dark:text-slate-200">
                No Exported Versions Yet
              </h4>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
                When you click <strong className="text-indigo-600 dark:text-indigo-400">Export HTML</strong> in your project preview, your versions will be automatically saved here for quick download or restoration.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 px-1">
                <span>Showing {versions.length} of 5 saved versions</span>
                <button
                  type="button"
                  onClick={handleClear}
                  className="inline-flex items-center space-x-1 text-rose-600 hover:text-rose-700 dark:text-rose-400 dark:hover:text-rose-300 font-medium cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Clear History</span>
                </button>
              </div>

              {versions.map((ver, index) => {
                const dateStr = new Date(ver.timestamp).toLocaleString(undefined, {
                  dateStyle: 'medium',
                  timeStyle: 'short',
                });
                const isDownloading = downloadingId === ver.id;
                const isSuccess = successId === ver.id;

                return (
                  <div
                    key={ver.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50/50 p-4 transition-colors hover:border-indigo-300 dark:border-slate-800 dark:bg-[#101A3B]/60 dark:hover:border-indigo-500/50"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center space-x-2">
                        <span className="inline-flex items-center justify-center rounded-md bg-indigo-100 px-2 py-0.5 text-[10px] font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                          #{versions.length - index}
                        </span>
                        <h4 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                          {ver.brandName || 'Untitled Website'}
                        </h4>
                        <span className="rounded-md bg-slate-200 px-2 py-0.5 text-[10px] font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                          {ver.category}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Exported on {dateStr} • {(ver.html.length / 1024).toFixed(1)} KB HTML
                      </p>
                    </div>

                    <div className="flex items-center space-x-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleDownloadItem(ver)}
                        disabled={isDownloading}
                        className="inline-flex min-h-[36px] items-center space-x-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm transition-colors hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:bg-[#15224A] dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer disabled:opacity-50"
                      >
                        {isSuccess ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-500" />
                            <span className="text-emerald-600 dark:text-emerald-400">Downloaded</span>
                          </>
                        ) : (
                          <>
                            <Download className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                            <span>Download</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          onRevert(ver.siteSnapshot);
                          onClose();
                        }}
                        className="inline-flex min-h-[36px] items-center space-x-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-indigo-500 cursor-pointer"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        <span>Revert to Version</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-slate-200 bg-slate-50 px-6 py-4 dark:border-slate-800 dark:bg-[#070D20] flex items-center justify-between">
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Reverting replaces your active preview with the selected exported snapshot.
          </p>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[38px] items-center rounded-xl bg-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
