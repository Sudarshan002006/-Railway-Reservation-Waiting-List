import React, { useState } from 'react';
import { Check, Copy, Download, FileCode2, Terminal } from 'lucide-react';
import {
  CPP_SOURCE_FILES,
  SAMPLE_RUN_TRANSCRIPT,
} from '../data/cppSourceFiles';

function triggerDownload(filename: string, content: string) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

const COMPILE_COMMANDS = [
  {
    id: 'single-compile',
    title: 'Option 1: Single-File Build (Fastest)',
    detail: 'Download railway_reservation.cpp and compile with warnings enabled.',
    command:
      'g++ -std=c++17 -Wall -Wextra railway_reservation.cpp -o railway && ./railway',
  },
  {
    id: 'multi-compile',
    title: 'Option 2: Modular Multi-File Build (Recommended for Submission)',
    detail: 'Place all 8 header/source files in one folder and compile together.',
    command:
      'g++ -std=c++17 -Wall -Wextra main.cpp ConfirmedList.cpp WaitingQueue.cpp ReservationSystem.cpp -o railway && ./railway',
  },
  {
    id: 'asan-compile',
    title: 'Option 3: Verify Zero Memory Leaks (AddressSanitizer)',
    detail: 'Confirm every new ConfirmedNode / WaitingNode is freed by delete.',
    command:
      'g++ -std=c++17 -g -fsanitize=address,leak railway_reservation.cpp -o railway_asan && ./railway_asan',
  },
];

export const CppCodeHub: React.FC = () => {
  const [activeFileId, setActiveFileId] = useState<string>(CPP_SOURCE_FILES[0].id);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const activeFile =
    CPP_SOURCE_FILES.find((f) => f.id === activeFileId) ?? CPP_SOURCE_FILES[0];

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === id ? null : prev));
      }, 1800);
    } catch {
      // Fallback copy if clipboard API is restricted in sandbox
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === id ? null : prev));
      }, 1800);
    }
  };

  const codeLines = activeFile.code.trimEnd().split('\n');

  return (
    <div className="space-y-8">
      {/* Page Intro */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Complete C++17 Source Code & Build Guide
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
            Implemented from scratch with raw pointers, manual <code className="text-slate-800">new</code> / <code className="text-slate-800">delete</code>, and leak-free destructors—zero STL list or queue libraries. Use the single-file bundle for instant testing or the 8 modular files for project submission.
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            triggerDownload(CPP_SOURCE_FILES[0].filename, CPP_SOURCE_FILES[0].code)
          }
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#DF1F26] hover:bg-[#BF1920] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          Download railway_reservation.cpp
        </button>
      </div>

      {/* Modular File Browser + Code Viewer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Module List */}
        <aside className="lg:col-span-4 bg-white border border-neutral-200 rounded-xl p-4">
          <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-neutral-100">
            <h2 className="text-sm font-semibold text-[#111318]">
              Project Modules
            </h2>
            <span className="text-xs font-mono tabular-nums text-[#525866]">
              {CPP_SOURCE_FILES.length} files
            </span>
          </div>

          <div className="space-y-1">
            {CPP_SOURCE_FILES.map((file) => {
              const selected = file.id === activeFile.id;
              return (
                <button
                  key={file.id}
                  type="button"
                  onClick={() => setActiveFileId(file.id)}
                  className={`w-full text-left px-3 py-2.5 rounded-lg transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[#111318] text-white border border-[#111318]'
                      : 'text-neutral-700 hover:bg-[#F4F5F7] border border-transparent'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 font-mono text-xs font-semibold truncate">
                      <FileCode2
                        className={`w-3.5 h-3.5 shrink-0 ${
                          selected ? 'text-[#DF1F26]' : 'text-neutral-400'
                        }`}
                      />
                      {file.filename}
                    </span>
                    <span
                      className={`font-mono text-[11px] tabular-nums shrink-0 ${
                        selected ? 'text-neutral-400' : 'text-[#525866]'
                      }`}
                    >
                      {file.lines}L
                    </span>
                  </div>
                  <div
                    className={`mt-0.5 text-xs truncate pl-5 ${
                      selected ? 'text-neutral-300' : 'text-[#525866]'
                    }`}
                  >
                    {file.role}
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Right Code Viewer */}
        <section className="lg:col-span-8 bg-[#111318] border border-neutral-800 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs">
              <span className="font-mono font-semibold text-white">
                {activeFile.filename}
              </span>
              <span aria-hidden="true" className="text-slate-600">
                ·
              </span>
              <span className="text-slate-400">{activeFile.role}</span>
              <span aria-hidden="true" className="text-slate-600">
                ·
              </span>
              <span className="font-mono tabular-nums text-slate-400">
                {activeFile.lines} lines
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleCopy(activeFile.id, activeFile.code)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copiedId === activeFile.id ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Copy File
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() =>
                  triggerDownload(activeFile.filename, activeFile.code)
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Save
              </button>
            </div>
          </div>

          <div className="max-h-[540px] overflow-auto p-4 font-mono text-[12px] leading-[1.65] text-slate-200 terminal-scroll">
            <table className="w-full border-collapse">
              <tbody>
                {codeLines.map((line, i) => (
                  <tr key={i} className="hover:bg-slate-800/40">
                    <td className="select-none pr-4 text-right text-slate-500 tabular-nums align-top w-10">
                      {i + 1}
                    </td>
                    <td className="whitespace-pre text-slate-100">{line}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Compile & Run Instructions */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <h2 className="text-lg font-semibold text-slate-900">
          How to Compile and Run
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Works out of the box with GCC (<code className="text-slate-800">g++</code>), Clang, or MinGW-w64 on Linux, macOS, and Windows. On Windows Command Prompt / PowerShell, replace <code className="text-slate-800">./railway</code> with <code className="text-slate-800">railway.exe</code>.
        </p>

        <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-4">
          {COMPILE_COMMANDS.map((item) => (
            <div
              key={item.id}
              className="border border-slate-200 rounded-lg p-4 flex flex-col justify-between gap-3 bg-slate-50/60"
            >
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  {item.title}
                </h3>
                <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                  {item.detail}
                </p>
              </div>
              <div className="bg-[#0F172A] rounded-md p-3 flex items-start justify-between gap-2">
                <code className="text-[11px] text-sky-200 break-all leading-relaxed">
                  {item.command}
                </code>
                <button
                  type="button"
                  onClick={() => handleCopy(item.id, item.command)}
                  aria-label={`Copy ${item.title}`}
                  className="p-1.5 text-slate-400 hover:text-white rounded shrink-0 cursor-pointer"
                >
                  {copiedId === item.id ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Verified Sample Run Transcript */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Verified Sample Run Transcript
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Demonstrates filling all 5 confirmed seats, queuing WL1 & WL2, cancelling a confirmed PNR, automatic FIFO promotion into Seat #2, and verifying updated seat availability.
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleCopy('sample-run', SAMPLE_RUN_TRANSCRIPT)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copiedId === 'sample-run' ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#059669]" />
                Copied Transcript
              </>
            ) : (
              <>
                <Terminal className="w-3.5 h-3.5 text-slate-500" />
                Copy Sample Output
              </>
            )}
          </button>
        </div>

        <pre className="bg-[#0F172A] text-slate-200 border border-slate-800 rounded-lg p-5 overflow-x-auto font-mono text-[12px] leading-[1.6] tabular-nums terminal-scroll">
          {SAMPLE_RUN_TRANSCRIPT}
        </pre>
      </section>
    </div>
  );
};
