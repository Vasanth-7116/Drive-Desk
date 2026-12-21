"use client";

import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";

export interface InstantTextInput {
  key: string;
  value: string;
  placeholder: string;
  wide?: boolean;
  onChange: (value: string) => void;
}

export interface InstantSelectInput {
  key: string;
  value: string;
  allLabel: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
}

export interface InstantCheckboxInput {
  checked: boolean;
  label: string;
  onChange: (checked: boolean) => void;
}

export function InstantFilterBar({
  textInputs,
  selects,
  checkbox,
  hasActiveFilters,
  onClearAll,
}: {
  textInputs: InstantTextInput[];
  selects: InstantSelectInput[];
  checkbox?: InstantCheckboxInput;
  hasActiveFilters: boolean;
  onClearAll: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl border bg-card p-4">
      {textInputs.map((t) => (
        <div
          key={t.key}
          className={
            t.wide
              ? "relative flex-1 min-w-[200px]"
              : "relative min-w-[170px] flex-1 sm:flex-initial"
          }
        >
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={t.value}
            onChange={(e) => t.onChange(e.target.value)}
            placeholder={t.placeholder}
            className="pl-8 pr-7"
          />
          {t.value && (
            <button
              type="button"
              onClick={() => t.onChange("")}
              aria-label={`Clear ${t.key}`}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      ))}

      {selects.map((s) => (
        <select
          key={s.key}
          value={s.value}
          onChange={(e) => s.onChange(e.target.value)}
          className="h-9 rounded-md border border-input bg-transparent px-3 text-sm"
        >
          <option value="">{s.allLabel}</option>
          {s.options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      ))}

      {checkbox && (
        <label className="flex w-full items-center gap-2 pt-1 text-sm text-muted-foreground cursor-pointer select-none">
          <input
            type="checkbox"
            checked={checkbox.checked}
            onChange={(e) => checkbox.onChange(e.target.checked)}
            className="h-4 w-4 rounded border-input accent-primary"
          />
          <span>{checkbox.label}</span>
        </label>
      )}

      {hasActiveFilters && (
        <button
          type="button"
          onClick={onClearAll}
          className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground ml-auto"
        >
          <X className="h-3 w-3" />
          Clear
        </button>
      )}
    </div>
  );
}
