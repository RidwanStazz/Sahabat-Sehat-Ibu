import { useState } from 'react';
import { Check, Copy, Download, FileCode2, X } from 'lucide-react';
import { ALL_FLUTTER_FILES, buildAllFlutterFilesBundle, FlutterProjectFile } from '../data/flutterExport';

interface FlutterCodeModalProps {
  open: boolean;
  onClose: () => void;
}

const CATEGORIES: Array<'Semua' | FlutterProjectFile['category']> = [
  'Semua',
  'Konfigurasi',
  'Core & Data',
  'Halaman',
  'Panduan APK',
];

function downloadTextFile(filename: string, content: string) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function FlutterCodeModal({ open, onClose }: FlutterCodeModalProps) {
  const [selectedCategory, setSelectedCategory] = useState<'Semua' | FlutterProjectFile['category']>('Semua');
  const [selectedPath, setSelectedPath] = useState<string>(ALL_FLUTTER_FILES[0].path);
  const [copiedPath, setCopiedPath] = useState<string | null>(null);

  if (!open) return null;

  const filtered =
    selectedCategory === 'Semua'
      ? ALL_FLUTTER_FILES
      : ALL_FLUTTER_FILES.filter((f) => f.category === selectedCategory);

  const activeFile =
    ALL_FLUTTER_FILES.find((f) => f.path === selectedPath) ?? filtered[0] ?? ALL_FLUTTER_FILES[0];

  const handleCopy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedPath(key);
      window.setTimeout(() => setCopiedPath(null), 1800);
    } catch {
      // Fallback ignored cleanly
    }
  };

  const handleDownloadCurrent = () => {
    const cleanName = activeFile.path.split('/').pop() ?? 'file.txt';
    downloadTextFile(cleanName, activeFile.content);
  };

  const handleDownloadAll = () => {
    downloadTextFile('sahabat_sehat_ibu_flutter_lengkap.txt', buildAllFlutterFilesBundle());
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-3 md:p-6 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="flutter-modal-title"
    >
      <div className="flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-teal-50 text-teal-800">
              <FileCode2 className="h-6 w-6" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 id="flutter-modal-title" className="text-lg font-extrabold text-slate-900 truncate">
                Paket Kode Flutter & Panduan Build APK
              </h2>
              <p className="text-xs text-slate-600 truncate">
                {ALL_FLUTTER_FILES.length} file siap salin untuk proyek Android Sahabat Sehat Ibu
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleDownloadAll}
              className="flex min-h-[44px] items-center gap-2 rounded-xl bg-teal-700 px-4 py-2 text-sm font-bold text-white hover:bg-teal-800 transition-colors whitespace-nowrap"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>Unduh Semua</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup paket kode Flutter"
              className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Category Filter */}
        <div className="flex items-center gap-2 overflow-x-auto border-b border-slate-100 bg-[#F7F9FC] px-6 py-3">
          {CATEGORIES.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setSelectedCategory(cat);
                  const nextList =
                    cat === 'Semua'
                      ? ALL_FLUTTER_FILES
                      : ALL_FLUTTER_FILES.filter((f) => f.category === cat);
                  if (nextList.length > 0 && !nextList.some((f) => f.path === selectedPath)) {
                    setSelectedPath(nextList[0].path);
                  }
                }}
                className={`min-h-[40px] rounded-xl px-4 py-1.5 text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-white text-teal-800 shadow-sm'
                    : 'text-slate-600 hover:bg-white/70 hover:text-slate-900'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Content split */}
        <div className="grid flex-1 min-h-0 grid-cols-1 md:grid-cols-12 overflow-hidden">
          {/* File list */}
          <nav
            aria-label="Daftar file proyek Flutter"
            className="max-h-48 overflow-y-auto border-b border-slate-200 bg-[#F7F9FC] p-3 md:col-span-4 md:max-h-none md:border-b-0 md:border-r"
          >
            <ul className="space-y-1">
              {filtered.map((file) => {
                const active = file.path === activeFile.path;
                return (
                  <li key={file.path}>
                    <button
                      type="button"
                      onClick={() => setSelectedPath(file.path)}
                      className={`w-full rounded-xl px-3.5 py-2.5 text-left transition-colors ${
                        active
                          ? 'bg-teal-700 text-white'
                          : 'text-slate-800 hover:bg-white'
                      }`}
                    >
                      <span className="block text-sm font-bold truncate">{file.title}</span>
                      <span className={`block font-mono text-[11px] truncate ${active ? 'text-teal-100' : 'text-slate-500'}`}>
                        {file.path}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>

          {/* Code Viewer */}
          <div className="flex min-h-0 flex-1 flex-col md:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3">
              <div className="min-w-0">
                <p className="font-mono text-sm font-bold text-slate-900 truncate">{activeFile.path}</p>
                <p className="text-xs text-slate-600">{activeFile.description}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleCopy(activeFile.content, activeFile.path)}
                  className="flex min-h-[40px] items-center gap-1.5 rounded-xl bg-slate-100 px-3.5 py-1.5 text-xs font-bold text-slate-800 hover:bg-slate-200 transition-colors whitespace-nowrap"
                >
                  {copiedPath === activeFile.path ? (
                    <>
                      <Check className="h-4 w-4 text-teal-700" aria-hidden="true" />
                      <span>Tersalin</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" aria-hidden="true" />
                      <span>Salin Kode</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadCurrent}
                  className="flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-1.5 text-xs font-bold text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  <span>Unduh File</span>
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-auto bg-[#0F172A] p-5">
              <pre className="font-mono text-[13px] leading-relaxed text-slate-100 whitespace-pre">
                <code>{activeFile.content}</code>
              </pre>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
