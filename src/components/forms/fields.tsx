"use client";

import { useId, type ReactNode, type InputHTMLAttributes, type TextareaHTMLAttributes, type SelectHTMLAttributes } from "react";
import { Check } from "@/components/brand/mark";

type FieldProps = {
  label: ReactNode;
  hint?: ReactNode;
  error?: string;
  optional?: boolean;
  children: (props: { id: string; "aria-invalid"?: true; "aria-describedby"?: string }) => ReactNode;
  className?: string;
};

/** Contenedor accesible: vincula label, ayuda y error con el control. */
export function Field({ label, hint, error, optional, children, className = "" }: FieldProps) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;
  return (
    <div className={className} data-field-error={error ? "true" : undefined}>
      <label htmlFor={id} className="field-label">
        {label}
        {optional ? <span className="ml-1.5 text-text-faint">(opcional)</span> : null}
      </label>
      {children({ id, "aria-invalid": error ? true : undefined, "aria-describedby": describedBy })}
      {hint && !error ? (
        <p id={hintId} className="field-hint">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className="field-error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function TextInput(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`input ${props.className ?? ""}`} />;
}

export function TextArea({ value, maxLength, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement> & { value: string }) {
  return (
    <div className="relative">
      <textarea {...props} value={value} maxLength={maxLength} className={`input ${props.className ?? ""}`} />
      {maxLength ? (
        <span className="pointer-events-none absolute right-3 bottom-2 text-xs text-text-faint tabular-nums" aria-hidden="true">
          {value.length}/{maxLength}
        </span>
      ) : null}
    </div>
  );
}

export function Select({ options, placeholder, ...props }: SelectHTMLAttributes<HTMLSelectElement> & { options: readonly { value: string; label: string }[]; placeholder?: string }) {
  return (
    <select {...props} className={`input ${props.className ?? ""}`}>
      {placeholder ? (
        <option value="" disabled>
          {placeholder}
        </option>
      ) : null}
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

type Option = { value: string; label: string; hint?: string };

/** Grupo de opciones únicas como tarjetas (radio). */
export function ChoiceCards({
  legend,
  name,
  options,
  value,
  onChange,
  error,
  columns = 1,
  renderAside,
  hideLegend,
}: {
  legend: ReactNode;
  name: string;
  options: readonly Option[];
  value: string | undefined;
  onChange: (value: string) => void;
  error?: string;
  columns?: 1 | 2 | 3;
  renderAside?: (option: Option, index: number, checked: boolean) => ReactNode;
  hideLegend?: boolean;
}) {
  const errorId = useId();
  const cols = { 1: "", 2: "sm:grid-cols-2", 3: "sm:grid-cols-2 lg:grid-cols-3" }[columns];
  return (
    <fieldset aria-describedby={error ? errorId : undefined} data-field-error={error ? "true" : undefined}>
      <legend className={hideLegend ? "sr-only" : "field-label mb-3"}>{legend}</legend>
      <div className={`grid gap-2.5 ${cols}`}>
        {options.map((o, i) => {
          const checked = value === o.value;
          return (
            <label key={o.value} className="choice cursor-pointer" data-checked={checked}>
              <input type="radio" name={name} value={o.value} checked={checked} onChange={() => onChange(o.value)} className="sr-only" />
              <span className="choice-mark" aria-hidden="true">
                {checked ? <span className="size-2 rounded-full bg-acid-ink" /> : null}
              </span>
              <span className="grid flex-1 gap-0.5">
                <span>{o.label}</span>
                {o.hint ? <span className="text-[0.9375rem] leading-snug text-text-dim">{o.hint}</span> : null}
              </span>
              {renderAside?.(o, i, checked)}
            </label>
          );
        })}
      </div>
      {error ? (
        <p id={errorId} className="field-error" role="alert">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}

/** Selección múltiple como chips (checkbox). */
export function ChipGroup({
  legend,
  options,
  values,
  onChange,
  error,
  hint,
  hideLegend,
}: {
  legend: ReactNode;
  options: readonly Option[];
  values: string[];
  onChange: (values: string[]) => void;
  error?: string;
  hint?: ReactNode;
  hideLegend?: boolean;
}) {
  const errorId = useId();
  const hintId = useId();
  return (
    <fieldset aria-describedby={[error ? errorId : "", hint ? hintId : ""].join(" ").trim() || undefined} data-field-error={error ? "true" : undefined}>
      <legend className={hideLegend ? "sr-only" : "field-label mb-3"}>{legend}</legend>
      {hint ? (
        <p id={hintId} className="field-hint -mt-2 mb-3">
          {hint}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        {options.map((o) => {
          const checked = values.includes(o.value);
          return (
            <label key={o.value} className="chip cursor-pointer has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-acid" data-checked={checked}>
              <input
                type="checkbox"
                value={o.value}
                checked={checked}
                onChange={() => onChange(checked ? values.filter((v) => v !== o.value) : [...values, o.value])}
                className="sr-only"
              />
              {checked ? <Check className="size-3.5" /> : null}
              {o.label}
            </label>
          );
        })}
      </div>
      {error ? (
        <p id={errorId} className="field-error" role="alert">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}

/** Honeypot invisible para bots (no accesible a lectores ni al teclado). */
export function Honeypot({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
      <label>
        No completar
        <input tabIndex={-1} autoComplete="off" value={value} onChange={(e) => onChange(e.target.value)} name="website2" />
      </label>
    </div>
  );
}

/** Mueve el foco al primer campo con error (tras validar un paso). */
export function focusFirstError(container: HTMLElement | null) {
  window.setTimeout(() => {
    const target = container?.querySelector<HTMLElement>('[data-field-error="true"] input:not(.sr-only), [data-field-error="true"] textarea, [data-field-error="true"] select, [data-field-error="true"] input');
    target?.focus();
    target?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, 30);
}
