import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { X, Globe, Sparkles, Trash2, ArrowRight, FolderKanban } from 'lucide-react';
import type { GeneratedWebsiteData } from '../types/website';
import { loadSavedWebsites, clearSavedWebsites, type SavedWebsiteRecord } from '../utils/savedWebsitesStorage';

interface SavedWebsitesModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoadSite: (site: GeneratedWebsiteData) => void;
}

export function SavedWebsitesModal({
  isOpen,
  onClose,
  onLoadSite,
}: SavedWebsitesModalProps) {
  const [savedSites, setSavedSites] = useState<SavedWebsiteRecord[]>([]);

  useEffect(() => {
    if (isOpen) {
      setSavedSites(loadSavedWebsites());
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleClear = () => {
    clearSavedWebsites();
    setSavedSites([]);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-md">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 10 }}
        className="relative w-full max-w-3xl max-h-[85vh] flex flex-col rounded-2xl border border-slate-700 bg-[#0B1228] text-slate-100 shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-indigo-600/20 p-2.5 border border-indigo-500/30 text-indigo-400">
              <FolderKanban className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-white">
                My Generated Websites Library
              </h2>
              <p className="text-xs text-slate-400">
                Browse, preview, and load all websites you have generated in this session.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto flex-1 space-y-4">
          {savedSites.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-800 bg-[#070C1D] p-12 text-center">
              <Globe className="mx-auto h-12 w-12 text-slate-600 mb-3" />
              <h3 className="font-display text-base font-bold text-white">No Generated Websites Saved Yet</h3>
              <p className="mt-1 text-xs text-slate-400 max-w-md mx-auto">
                Whenever you generate a website using the AI prompt generator or sample templates, it will automatically appear here for instant retrieval.
              </p>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between text-xs text-slate-400 px-1">
                <span>{savedSites.length} generated websites stored</span>
                <button
                  type="button"
                  onClick={handleClear}
                  className="inline-flex items-center gap-1 text-rose-400 hover:text-rose-300 font-medium cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Clear All</span>
                </button>
              </div>

              <div className="grid gap-3">
                {savedSites.map((record) => {
                  const dateStr = new Date(record.timestamp).toLocaleString(undefined, {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  });
                  return (
                    <div
                      key={record.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-slate-800 bg-[#070C1D] p-4 hover:border-indigo-500/50 transition-all"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="rounded-md bg-indigo-500/20 text-indigo-300 px-2 py-0.5 text-[10px] font-mono font-bold">
                            {record.site.category}
                          </span>
                          <h3 className="font-display text-sm font-bold text-white">
                            {record.site.brandName}
                          </h3>
                        </div>
                        <p className="text-xs text-slate-400 line-clamp-1">
                          Prompt: &ldquo;{record.prompt}&rdquo;
                        </p>
                        <p className="text-[11px] text-slate-500 font-mono">
                          Generated on {dateStr}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          onLoadSite(record.site);
                          onClose();
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500 transition-colors cursor-pointer shrink-0 shadow-md"
                      >
                        <span>Load Site</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end border-t border-slate-800 px-6 py-4 bg-[#070C1D]">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-slate-800 px-5 py-2 text-xs font-semibold text-white hover:bg-slate-700 transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </motion.div>
    </div>
  );
}
