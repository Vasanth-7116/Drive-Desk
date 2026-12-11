"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";

export interface FilterSelectConfig {
  name: string;
  defaultValue: string;
  allLabel: string;
  options: { value: string; label: string }[];
}

export interface FilterTextConfig {
  name: string;
  defaultValue: string;
  placeholder: string;
  wide?: boolean;
}

export interface FilterCheckboxConfig {
  name: string;
  checked: boolean;
  label: string;
}

interface AutoFilterBarProps {
  textInputs: FilterTextConfig[];
  selects: FilterSelectConfig[];
  checkbox?: FilterCheckboxConfig;
}

export function AutoFilterBar({
  textInputs,
  selects,
  checkbox,
}: AutoFilterBarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [textValues, setTextValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(textInputs.map((t) => [t.name, t.defaultValue]))
  );

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  function getSelectValue(name: string, fallback: string) {
    return searchParams.get(name) ?? fallback;
  }

  const isCheckboxChecked = checkbox
    ? searchParams.get(checkbox.name) === "1"
    : false;

  function buildUrl(
    nextText: Record<string, string>,
    overrides?: Record<string, string | null>
  ) {
    const params = new URLSearchParams(searchParams.toString());

    for (const t of textInputs) {
      const val = (nextText[t.name] ?? "").trim();
      if (val) {
        params.set(t.name, val);
      } else {
        params.delete(t.name);
      }
    }

    if (overrides) {
      for (const [k, v] of Object.entries(overrides)) {
        if (v) {
          params.set(k, v);
        } else {
          params.delete(k);
        }
      }
    }

    const qs = params.toString();
    return qs ? `${pathname}?${qs}` : pathname;
  }

  function handleTextChange(name: string, value: string) {
    const nextText = { ...textValues, [name]: value };
    setTextValues(nextText);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      router.push(buildUrl(nextText));
    }, 300);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (debounceRef.current) clearTimeout(debounceRef.current);
    router.push(buildUrl(textValues));
  }

  function handleSelectChange(name: string, value: string) {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    router.push(buildUrl(textValues, { [name]: value || null }));
  }

  function handleCheckboxChange(checked: boolean) {
    if (!checkbox) return;
    if (debounceRef.current) clearTimeout(debounceRef.current);
    router.push(buildUrl(textValues, { [checkbox.name]: checked ? "1" : null }));
  }

  function handleClearAll() {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    setTextValues(Object.fromEntries(textInputs.map((t) => [t.name, ""])));
    router.push(pathname);
  }

  const hasActiveFilters =
    Object.values(textValues).some((v) => v.trim().length > 0) ||
    selects.some((s) => Boolean(getSelectValue(s.name, s.defaultValue))) ||
    isCheckboxChecked;

  const totalCols =
    textInputs.reduce((acc, t) => acc + (t.wide ? 2 : 1), 0) + selects.length;

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-3 rounded-xl border bg-card p-4"
    >
      <div
        className={`grid gap-3 sm:grid-cols-2 ${
          totalCols >= 4 ? "lg:grid-cols-4" : "lg:grid-cols-3"
        }`}
      >
        {textInputs.map((input, idx) => {
          const val = textValues[input.name] ?? "";
          return (
            <div
              key={input.name}
              className={`relative ${input.wide ? "sm:col-span-2" : ""}`}
            >
              {idx === 0 && (
                <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              )}
              <Input
                name={input.name}
                value={val}
                onChange={(e) => handleTextChange(input.name, e.target.value)}
                placeholder={input.placeholder}
                className={`${idx === 0 ? "pl-8" : ""} ${val ? "pr-8" : ""}`}
              />
              {val && (
                <button
                  type="button"
                  onClick={() => {
                    if (debounceRef.current) clearTimeout(debounceRef.current);
                    const nextText = { ...textValues, [input.name]: "" };
                    setTextValues(nextText);
                    router.push(buildUrl(nextText));
                  }}
                  aria-label={`Clear ${input.name}`}
                  className="absolute right-2.5 top-2.5 text-muted-foreground hover:text-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          );
        })}

        {selects.map((sel) => (
          <select
            key={sel.name}
            name={sel.name}
            value={getSelectValue(sel.name, sel.defaultValue)}
            onChange={(e) => handleSelectChange(sel.name, e.target.value)}
            className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
          >
            <option value="">{sel.allLabel}</option>
            {sel.options.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        ))}
      </div>

      {(checkbox || hasActiveFilters) && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          {checkbox ? (
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isCheckboxChecked}
                onChange={(e) => handleCheckboxChange(e.target.checked)}
                className="h-4 w-4 rounded border"
              />
              {checkbox.label}
            </label>
          ) : (
            <span />
          )}

          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleClearAll}
              className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
            >
              <X className="h-3.5 w-3.5" />
              Clear filters
            </button>
          )}
        </div>
      )}
    </form>
  );
}
