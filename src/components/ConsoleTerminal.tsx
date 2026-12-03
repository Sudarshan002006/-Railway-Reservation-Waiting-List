import React, { useEffect, useRef, useState } from 'react';
import { FastForward, Play, RotateCcw, Square, Terminal } from 'lucide-react';

export interface ConsoleLine {
  id: number;
  text: string;
  tone?: 'default' | 'input' | 'success' | 'warning' | 'error' | 'heading' | 'muted';
}

export interface DemoProgress {
  active: boolean;
  stepIndex: number;
  totalSteps: number;
  nextLabel: string;
  autoPlaying: boolean;
}

interface ConsoleTerminalProps {
  lines: ConsoleLine[];
  promptLabel: string;
  isExited: boolean;
  onSubmitInput: (value: string) => void;
  onQuickMenuChoice: (choice: string) => void;
  onQuickBookSample: () => void;
  onRestartSession: () => void;
  demoProgress: DemoProgress;
  onDemoStep: () => void;
  onDemoToggleAuto: () => void;
  onDemoStop: () => void;
}

export const ConsoleTerminal: React.FC<ConsoleTerminalProps> = ({
  lines,
  promptLabel,
  isExited,
  onSubmitInput,
  onQuickMenuChoice,
  onQuickBookSample,
  onRestartSession,
  demoProgress,
  onDemoStep,
  onDemoToggleAuto,
  onDemoStop,
}) => {
  const [inputValue, setInputValue] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [historyIdx, setHistoryIdx] = useState<number>(-1);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [lines]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isExited) return;
    const raw = inputValue;
    if (raw.trim().length > 0) {
      setHistory((prev) => [raw, ...prev.slice(0, 29)]);
    }
    setHistoryIdx(-1);
    setInputValue('');
    onSubmitInput(raw);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowUp' && history.length > 0) {
      e.preventDefault();
      const nextIdx = Math.min(historyIdx + 1, history.length - 1);
      setHistoryIdx(nextIdx);
      setInputValue(history[nextIdx]);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIdx <= 0) {
        setHistoryIdx(-1);
        setInputValue('');
      } else {
        const nextIdx = historyIdx - 1;
        setHistoryIdx(nextIdx);
        setInputValue(history[nextIdx]);
      }
    }
  };

  const toneClass = (tone?: ConsoleLine['tone']) => {
    switch (tone) {
      case 'input':
        return 'text-white font-medium';
      case 'success':
        return 'text-emerald-400';
      case 'warning':
        return 'text-amber-300';
      case 'error':
        return 'text-red-400';
      case 'heading':
        return 'text-white font-semibold';
      case 'muted':
        return 'text-neutral-400';
      default:
        return 'text-neutral-200';
    }
  };

  return (
    <div className="bg-[#111318] border border-neutral-800 rounded-xl flex flex-col overflow-hidden h-[490px]">
      {/* Terminal Header */}
      <div className="px-4 py-3 border-b border-neutral-800 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-medium text-neutral-100">
          <Terminal className="w-4 h-4 text-[#DF1F26] shrink-0" />
          <span className="whitespace-nowrap">Dispatch Console</span>
          <span aria-hidden="true" className="text-neutral-600">
            ·
          </span>
          <span className="font-mono text-neutral-400 whitespace-nowrap">
            ./railway
          </span>
        </div>

        <button
          type="button"
          onClick={onRestartSession}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-neutral-300 hover:text-white bg-neutral-800/80 hover:bg-neutral-800 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RotateCcw className="w-3 h-3" />
          Reset
        </button>
      </div>

      {/* Guided Demo Stepper Bar */}
      {demoProgress.active && (
        <div className="px-4 py-2.5 bg-[#181B22] border-b border-neutral-800 flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs text-neutral-300 font-mono tabular-nums">
            <span className="text-[#DF1F26] font-semibold">
              Demo {demoProgress.stepIndex}/{demoProgress.totalSteps}
            </span>{' '}
            · {demoProgress.nextLabel}
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onDemoStep}
              disabled={demoProgress.stepIndex >= demoProgress.totalSteps}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-white bg-[#DF1F26] hover:bg-[#BF1920] disabled:opacity-40 rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FastForward className="w-3 h-3" />
              Next
            </button>
            <button
              type="button"
              onClick={onDemoToggleAuto}
              disabled={demoProgress.stepIndex >= demoProgress.totalSteps}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-neutral-200 bg-neutral-800 hover:bg-neutral-700 disabled:opacity-40 rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {demoProgress.autoPlaying ? (
                <>
                  <Square className="w-3 h-3" />
                  Pause
                </>
              ) : (
                <>
                  <Play className="w-3 h-3" />
                  Auto
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onDemoStop}
              className="px-2 py-1 text-xs text-neutral-400 hover:text-neutral-200 cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {/* Scrollable Monospace Output Buffer */}
      <div
        ref={scrollRef}
        onClick={() => inputRef.current?.focus()}
        className="flex-1 overflow-y-auto px-4 py-3 font-mono text-[12px] leading-[1.6] tabular-nums terminal-scroll cursor-text"
      >
        {lines.map((line) => (
          <div
            key={line.id}
            className={`whitespace-pre-wrap break-words ${toneClass(line.tone)}`}
          >
            {line.text || '\u00A0'}
          </div>
        ))}
      </div>

      {/* Interactive Input Prompt */}
      <div className="border-t border-neutral-800 bg-[#0B0D11] px-4 py-3">
        {isExited ? (
          <div className="flex items-center justify-between gap-3">
            <span className="font-mono text-xs text-neutral-400">
              Process exited (0) — all heap nodes freed.
            </span>
            <button
              type="button"
              onClick={onRestartSession}
              className="px-3 py-1.5 text-xs font-medium text-white bg-[#DF1F26] hover:bg-[#BF1920] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Restart Console
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex items-center gap-2">
            <label
              htmlFor="cli-input"
              className="font-mono text-xs text-[#DF1F26] font-semibold shrink-0 max-w-[55%] truncate"
              title={promptLabel}
            >
              {promptLabel}
            </label>
            <input
              ref={inputRef}
              id="cli-input"
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Type input & press Enter..."
              autoComplete="off"
              spellCheck={false}
              className="flex-1 min-w-0 bg-transparent font-mono text-xs text-white placeholder:text-neutral-500 focus:outline-none"
            />
            <button
              type="submit"
              className="px-2.5 py-1 text-xs font-medium text-neutral-200 bg-neutral-800 hover:bg-neutral-700 rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Enter
            </button>
          </form>
        )}

        {/* Quick Menu Shortcuts */}
        {!isExited && (
          <div className="mt-2.5 pt-2.5 border-t border-neutral-800/80 flex flex-wrap items-center gap-1.5">
            {[
              { key: '1', label: '1 Book' },
              { key: '2', label: '2 Cancel' },
              { key: '3', label: '3 PNR' },
              { key: '4', label: '4 Confirmed' },
              { key: '5', label: '5 Waiting' },
              { key: '6', label: '6 Seats' },
              { key: '8', label: '8 Route' },
              { key: '7', label: '7 Exit' },
            ].map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => onQuickMenuChoice(item.key)}
                className="px-2 py-1 text-[11px] font-mono text-neutral-300 bg-neutral-800/80 hover:bg-neutral-700 hover:text-white rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={onQuickBookSample}
              className="ml-auto px-2.5 py-1 text-[11px] font-mono text-white bg-[#DF1F26]/90 hover:bg-[#DF1F26] rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              + Quick Book
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
