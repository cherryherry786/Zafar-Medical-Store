import { forwardRef, type InputHTMLAttributes, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, hint, id, className = "", ...rest }, ref) => {
    const inputId =
      id ||
      (label
        ? `input-${label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`
        : undefined);
    return (
      <div className="flex flex-col gap-1.5 w-full">
        {label && (
          <label htmlFor={inputId} className="text-sm font-medium text-[#14261F]">
            {label}
          </label>
        )}
        <input
          ref={ref}
          id={inputId}
          aria-invalid={Boolean(error)}
          aria-label={!label ? rest["aria-label"] || rest.placeholder : undefined}
          className={`h-12 w-full rounded-[10px] border bg-white px-3.5 text-sm text-[#14261F] placeholder:text-[#5E7068] transition-colors ${
            error ? "border-[#D64545]" : "border-[#D8E5DE] focus:border-[#12805C]"
          } ${className}`}
          {...rest}
        />
        {error ? (
          <p className="text-xs font-medium text-[#D64545]">{error}</p>
        ) : hint ? (
          <p className="text-xs text-[#5E7068]">{hint}</p>
        ) : null}
      </div>
    );
  }
);
Input.displayName = "Input";

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, error, id, className = "", children, ...rest }, ref) => {
    const selectId =
      id ||
      (label
        ? `select-${label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`
        : undefined);
    return (
      <div className="flex flex-col gap-1.5 w-full">
        {label && (
          <label htmlFor={selectId} className="text-sm font-medium text-[#14261F]">
            {label}
          </label>
        )}
        <select
          ref={ref}
          id={selectId}
          aria-invalid={Boolean(error)}
          className={`h-12 w-full rounded-[10px] border bg-white px-3.5 text-sm text-[#14261F] transition-colors ${
            error ? "border-[#D64545]" : "border-[#D8E5DE] focus:border-[#12805C]"
          } ${className}`}
          {...rest}
        >
          {children}
        </select>
        {error && <p className="text-xs font-medium text-[#D64545]">{error}</p>}
      </div>
    );
  }
);
Select.displayName = "Select";

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ label, error, id, className = "", rows = 3, ...rest }, ref) => {
    const areaId =
      id ||
      (label
        ? `textarea-${label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`
        : undefined);
    return (
      <div className="flex flex-col gap-1.5 w-full">
        {label && (
          <label htmlFor={areaId} className="text-sm font-medium text-[#14261F]">
            {label}
          </label>
        )}
        <textarea
          ref={ref}
          id={areaId}
          rows={rows}
          aria-invalid={Boolean(error)}
          aria-label={!label ? rest["aria-label"] || rest.placeholder : undefined}
          className={`w-full rounded-[10px] border bg-white p-3.5 text-sm text-[#14261F] placeholder:text-[#5E7068] transition-colors ${
            error ? "border-[#D64545]" : "border-[#D8E5DE] focus:border-[#12805C]"
          } ${className}`}
          {...rest}
        />
        {error && <p className="text-xs font-medium text-[#D64545]">{error}</p>}
      </div>
    );
  }
);
Textarea.displayName = "Textarea";
