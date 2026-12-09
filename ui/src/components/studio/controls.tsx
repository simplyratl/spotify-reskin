import { RotateCcw } from "lucide-react";
import { useId, type ReactNode } from "react";

import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";

/** A section inside an inspector tab. */
export function Section({ title, aside, children, className }: { title: string; aside?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn("border-b border-[var(--rule)] px-5 py-5 last:border-b-0", className)}>
      <div className="mb-3.5 flex items-baseline justify-between gap-3">
        <h3 className="text-[13px] font-semibold tracking-[-0.005em] text-[var(--ink)]">{title}</h3>
        {aside}
      </div>
      <div className="flex flex-col gap-3.5">{children}</div>
    </section>
  );
}

function ResetButton({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Reset ${label}`}
      title="Back to Spotify's default"
      className="grid size-6 place-items-center rounded text-[var(--ink-3)] transition-colors hover:bg-[var(--well)] hover:text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-[var(--signal)]"
    >
      <RotateCcw className="size-3.5" />
    </button>
  );
}

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;

/** One palette slot: swatch, value and native picker. Empty means "derived automatically". */
export function ColorField({
  label,
  hint,
  value,
  resolved,
  onChange,
  large,
}: {
  label: string;
  hint?: string;
  value: string | undefined;
  resolved: string;
  onChange: (v: string | undefined) => void;
  large?: boolean;
}) {
  const id = useId();
  const isSet = !!value?.trim();
  return (
    <div className={cn("group flex items-center gap-3", large && "gap-3.5")}>
      <label
        className={cn(
          "relative shrink-0 cursor-pointer overflow-hidden rounded-md shadow-[inset_0_0_0_1px_rgba(0,0,0,.18)] focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[var(--signal)]",
          large ? "size-11" : "size-8",
        )}
        style={{ background: resolved }}
        title="Pick a colour"
      >
        <input
          type="color"
          className="absolute inset-0 size-full cursor-pointer opacity-0"
          value={HEX.test(value ?? "") ? expand(value!) : "#808080"}
          onChange={(e) => onChange(e.target.value)}
          aria-label={`${label} colour picker`}
        />
      </label>
      <div className="min-w-0 flex-1">
        <label htmlFor={id} className={cn("block leading-tight text-[var(--ink)]", large ? "text-[14px] font-semibold" : "text-[13px] font-medium")}>
          {label}
        </label>
        {hint && <div className="truncate text-[12px] leading-tight text-[var(--ink-3)]">{hint}</div>}
      </div>
      <input
        id={id}
        value={value ?? ""}
        placeholder="auto"
        spellCheck={false}
        onChange={(e) => onChange(e.target.value || undefined)}
        className="h-8 w-[92px] rounded-md border border-[var(--rule)] bg-[var(--well)] px-2 font-[family-name:var(--font-figures)] text-[12px] text-[var(--ink)] tabular-nums placeholder:text-[var(--ink-3)] focus-visible:border-[var(--ink)] focus-visible:outline-none"
      />
      <div className="w-6">{isSet && <ResetButton onClick={() => onChange(undefined)} label={label} />}</div>
    </div>
  );
}

function expand(hex: string) {
  return hex.length === 4 ? "#" + [...hex.slice(1)].map((c) => c + c).join("") : hex;
}

/** A labelled slider with Spotify's default shown when unset. */
export function Fader({
  label,
  value,
  fallback,
  min,
  max,
  step = 1,
  unit = "px",
  onChange,
}: {
  label: string;
  value: number | undefined;
  fallback: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (v: number | undefined) => void;
}) {
  const current = value ?? fallback;
  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <span className="text-[13px] font-medium text-[var(--ink)]">{label}</span>
        <span className="flex items-center gap-1.5">
          <span className={cn("text-[12px] tabular-nums", value === undefined ? "text-[var(--ink-3)]" : "font-semibold text-[var(--ink)]")}>
            {value === undefined ? `Default (${fallback}${unit})` : `${value}${unit}`}
          </span>
          <span className="w-6">{value !== undefined && <ResetButton onClick={() => onChange(undefined)} label={label} />}</span>
        </span>
      </div>
      <Slider
        min={min}
        max={max}
        step={step}
        value={[current]}
        onValueChange={(v) => onChange(Array.isArray(v) ? v[0] : (v as number))}
        aria-label={label}
      />
    </div>
  );
}

/** A choice between a few positions. */
export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-[13px] font-medium text-[var(--ink)]">{label}</span>
      <ToggleGroup
        value={[value]}
        onValueChange={(v: unknown[]) => {
          const next = v[0] as T | undefined;
          if (next) onChange(next);
        }}
        variant="outline"
        size="sm"
        aria-label={label}
      >
        {options.map((o) => (
          <ToggleGroupItem key={o.value} value={o.value} className="px-3 text-[12px] data-[pressed]:bg-[var(--ink)] data-[pressed]:text-[var(--panel)]">
            {o.label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  );
}

export function SwitchRow({ label, hint, checked, onChange }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }) {
  const id = useId();
  return (
    <div className="flex items-center justify-between gap-4">
      <label htmlFor={id} className="min-w-0">
        <span className="block text-[13px] font-medium text-[var(--ink)]">{label}</span>
        {hint && <span className="block text-[12px] leading-snug text-[var(--ink-3)]">{hint}</span>}
      </label>
      <Switch id={id} checked={checked} onCheckedChange={(v) => onChange(!!v)} />
    </div>
  );
}
