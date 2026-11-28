'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Search, Sparkles, X } from 'lucide-react';
import { BIKE_CATALOG, filterBikePresets, type BikePreset } from '@/lib/bike-catalog';
import { Label } from '@/components/ui/input';

interface BikePresetSelectorProps {
  selectedPresetId: string | null;
  onSelect: (preset: BikePreset) => void;
  onClear: () => void;
}

export function BikePresetSelector({
  selectedPresetId,
  onSelect,
  onClear,
}: BikePresetSelectorProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedPreset = useMemo(
    () => BIKE_CATALOG.find((b) => b.id === selectedPresetId) ?? null,
    [selectedPresetId]
  );

  const filteredBikes = useMemo(() => filterBikePresets(query), [query]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (preset: BikePreset) => {
    onSelect(preset);
    setQuery('');
    setOpen(false);
  };

  const handleClear = () => {
    onClear();
    setQuery('');
    setOpen(false);
  };

  return (
    <div
      ref={containerRef}
      className="relative rounded-2xl border border-amber-500/25 bg-amber-500/5 p-3 space-y-2"
    >
      <div className="flex items-center justify-between gap-2">
        <Label className="mb-0 flex items-center gap-1.5 text-amber-300">
          <Sparkles className="w-3.5 h-3.5 text-amber-400" />
          Select Bike From Catalog (Auto-Fill)
        </Label>
        {selectedPreset && (
          <button
            type="button"
            onClick={handleClear}
            className="text-[11px] font-semibold text-slate-400 hover:text-amber-300 flex items-center gap-1 transition"
          >
            <X className="w-3 h-3" /> Clear
          </button>
        )}
      </div>

      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={open ? query : selectedPreset ? selectedPreset.name : query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            if (!open) setOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape' && open) {
              e.nativeEvent.stopImmediatePropagation();
              setOpen(false);
            }
          }}
          placeholder="Search bike name or brand (e.g. Classic 350, MT-15, Activa)..."
          aria-expanded={open}
          aria-controls="bike-catalog-listbox"
          aria-autocomplete="list"
          role="combobox"
          className="flex h-10 w-full rounded-xl border border-slate-800 bg-slate-950/90 pl-9 pr-9 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20 transition-colors"
        />
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-200"
          aria-label="Toggle bike catalog list"
        >
          <ChevronDown className={`w-4 h-4 transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>
      </div>

      {selectedPreset && !open && (
        <p className="text-[11px] text-emerald-400/90 font-medium">
          Auto-filled {selectedPreset.name} ({selectedPreset.tankCapacity}L tank · {selectedPreset.expectedMileage} km/L). You can edit any field below.
        </p>
      )}

      {!selectedPreset && !open && (
        <p className="text-[11px] text-slate-400">
          Pick a motorcycle to auto-fill specs, or leave blank to enter details manually.
        </p>
      )}

      {open && (
        <div
          id="bike-catalog-listbox"
          role="listbox"
          className="absolute left-0 right-0 top-full mt-1.5 z-30 max-h-60 overflow-y-auto rounded-xl border border-slate-700 bg-slate-950 shadow-2xl divide-y divide-slate-800/70"
        >
          {filteredBikes.length === 0 ? (
            <div className="px-3.5 py-4 text-xs text-slate-400 text-center">
              No matching bike found in catalog. You can enter your motorcycle details manually below.
            </div>
          ) : (
            filteredBikes.map((preset) => {
              const isSelected = preset.id === selectedPresetId;
              return (
                <button
                  key={preset.id}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => handleSelect(preset)}
                  className={`w-full text-left px-3.5 py-2.5 flex items-center justify-between gap-3 hover:bg-slate-900 transition ${
                    isSelected ? 'bg-amber-500/10 text-amber-300' : 'text-slate-200'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold truncate">{preset.name}</div>
                    <div className="text-[11px] text-slate-400 truncate">
                      {preset.manufacturer} · {preset.variant || preset.model}
                    </div>
                  </div>
                  <div className="shrink-0 text-right text-[11px] font-mono text-slate-300">
                    <span className="text-amber-400 font-semibold">{preset.tankCapacity}L</span>
                    <span className="text-slate-500 mx-1">·</span>
                    <span className="text-emerald-400 font-semibold">{preset.expectedMileage} km/L</span>
                  </div>
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
