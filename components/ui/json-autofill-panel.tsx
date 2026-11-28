'use client';

import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  Braces,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  Download,
  FileCode2,
  Sparkles,
  Upload,
} from 'lucide-react';
import { Button } from '@/components/ui/button';

export interface JsonAutofillResult {
  ok: boolean;
  message?: string;
}

interface JsonAutofillPanelProps {
  title?: string;
  description?: string;
  sampleData: unknown;
  sampleFilename: string;
  onApply: (parsed: unknown) => JsonAutofillResult | void;
  defaultOpen?: boolean;
}

export function JsonAutofillPanel({
  title = 'JSON Auto-Fill',
  description = 'Paste JSON or upload a .json file to auto-fill all fields before submitting.',
  sampleData,
  sampleFilename,
  onApply,
  defaultOpen = false,
}: JsonAutofillPanelProps) {
  const [open, setOpen] = useState(defaultOpen);
  const [rawJson, setRawJson] = useState('');
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const formattedSample = JSON.stringify(sampleData, null, 2);

  const handleCopySample = async () => {
    try {
      await navigator.clipboard.writeText(formattedSample);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setOpen(true);
      setRawJson(formattedSample);
      setFeedback({
        type: 'success',
        text: 'Clipboard unavailable — sample JSON loaded into the editor below.',
      });
    }
  };

  const handleDownloadSample = () => {
    const blob = new Blob([formattedSample], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = sampleFilename.endsWith('.json') ? sampleFilename : `${sampleFilename}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const applyJsonString = (text: string) => {
    setFeedback(null);
    if (!text.trim()) {
      setFeedback({ type: 'error', text: 'Paste JSON data or upload a .json file first.' });
      return;
    }

    try {
      const parsed = JSON.parse(text);
      const res = onApply(parsed);
      if (res && !res.ok) {
        setFeedback({ type: 'error', text: res.message || 'Could not apply JSON data.' });
        return;
      }
      setFeedback({
        type: 'success',
        text: res?.message || 'Form auto-filled from JSON. Review the fields and submit when ready.',
      });
    } catch (err: unknown) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? `Invalid JSON: ${err.message}` : 'Invalid JSON format.',
      });
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      setRawJson(content);
      setOpen(true);
      applyJsonString(content);
    };
    reader.onerror = () => {
      setFeedback({ type: 'error', text: 'Failed to read the selected JSON file.' });
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="rounded-2xl border border-amber-500/25 bg-amber-500/5 p-3 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          className="flex items-center gap-2 text-left group"
          aria-expanded={open}
        >
          <div className="w-7 h-7 rounded-lg bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
            <Braces className="w-3.5 h-3.5" />
          </div>
          <div>
            <div className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
              <span>{title}</span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-amber-400 transition-transform ${open ? 'rotate-180' : ''}`}
              />
            </div>
            <div className="text-[11px] text-slate-400">{description}</div>
          </div>
        </button>

        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={handleCopySample}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-700 bg-slate-900 text-[11px] font-semibold text-slate-200 hover:border-amber-500/40 hover:text-amber-300 transition"
            title="Copy sample JSON"
          >
            {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
            <span>{copied ? 'Copied!' : 'Copy Sample'}</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadSample}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-700 bg-slate-900 text-[11px] font-semibold text-slate-200 hover:border-amber-500/40 hover:text-amber-300 transition"
            title="Download sample JSON file"
          >
            <Download className="w-3 h-3" />
            <span>Download Sample</span>
          </button>
        </div>
      </div>

      {open && (
        <div className="space-y-2.5 pt-2 border-t border-slate-800/80">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 flex-wrap">
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleFileChange}
                className="hidden"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
                className="h-8 text-[11px]"
              >
                <Upload className="w-3.5 h-3.5 mr-1" /> Upload .json
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setRawJson(formattedSample);
                  setFeedback(null);
                }}
                className="h-8 text-[11px] text-amber-300"
              >
                <FileCode2 className="w-3.5 h-3.5 mr-1" /> Load Sample in Editor
              </Button>
            </div>

            {rawJson.trim() && (
              <button
                type="button"
                onClick={() => {
                  setRawJson('');
                  setFeedback(null);
                }}
                className="text-[11px] text-slate-400 hover:text-slate-200"
              >
                Clear JSON
              </button>
            )}
          </div>

          <textarea
            value={rawJson}
            onChange={(e) => setRawJson(e.target.value)}
            rows={6}
            spellCheck={false}
            placeholder="Paste your JSON here, or click 'Load Sample in Editor' / 'Upload .json'..."
            className="w-full rounded-xl border border-slate-800 bg-slate-950/90 p-3 font-mono text-[11px] leading-relaxed text-slate-200 placeholder:text-slate-500 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
          />

          {feedback && (
            <div
              className={`flex items-center gap-2 p-2.5 rounded-xl text-xs border ${
                feedback.type === 'success'
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                  : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
              }`}
            >
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{feedback.text}</span>
            </div>
          )}

          <div className="flex justify-end">
            <Button
              type="button"
              variant="amber"
              size="sm"
              onClick={() => applyJsonString(rawJson)}
              className="h-8 text-xs"
            >
              <Sparkles className="w-3.5 h-3.5 mr-1.5" /> Auto-Fill Form from JSON
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
