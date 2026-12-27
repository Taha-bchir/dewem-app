'use client';

import { useState, type ChangeEvent } from 'react';
import { CircleAlert, Eye, EyeOff } from 'lucide-react';

import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

type AuthTextFieldProps = {
  id: string;
  label: string;
  type?: React.HTMLInputTypeAttribute;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  placeholder?: string;
  autoComplete?: string;
  maxLength?: number;
  required?: boolean;
  disabled?: boolean;
  error?: string | null;
  hint?: string;
  labelRight?: React.ReactNode;
};

export function AuthTextField({
  id,
  label,
  type = 'text',
  value,
  onChange,
  onBlur,
  placeholder,
  autoComplete,
  maxLength,
  required,
  disabled,
  error,
  hint,
  labelRight,
}: AuthTextFieldProps) {
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const hasError = Boolean(error);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <Label
          htmlFor={id}
          className="font-clash text-[14px] font-medium text-[var(--fh-text)]"
        >
          {label}
        </Label>
        {labelRight}
      </div>

      <Input
        id={id}
        type={type}
        value={value}
        onChange={(event: ChangeEvent<HTMLInputElement>) =>
          onChange(event.target.value)
        }
        onBlur={onBlur}
        placeholder={placeholder}
        autoComplete={autoComplete}
        maxLength={maxLength}
        required={required}
        disabled={disabled}
        aria-invalid={hasError}
        aria-describedby={hasError ? errorId : hint ? hintId : undefined}
        className={cn(
          'font-inter-tight h-[50px] rounded-[14px] border border-[var(--fh-border)] bg-[var(--fh-surface-input)] px-4 text-[15px] text-[var(--fh-text)] shadow-none transition-colors placeholder:text-[var(--fh-text-muted)] focus-visible:border-[#C35439] focus-visible:bg-[var(--fh-surface)] focus-visible:ring-0',
          hasError && 'border-[#C35439] focus-visible:border-[#C35439]',
        )}
      />

      {hasError ? (
        <p
          id={errorId}
          className="font-inter-tight text-xs leading-5 text-[#C35439] dark:text-[#FF8A70]"
          role="alert"
        >
          {error}
        </p>
      ) : hint ? (
        <p
          id={hintId}
          className="font-inter-tight text-xs leading-5 text-[var(--fh-text-muted)]"
        >
          {hint}
        </p>
      ) : null}
    </div>
  );
}

type AuthPasswordFieldProps = Omit<AuthTextFieldProps, 'type'>;

export function AuthPasswordField({
  id,
  label,
  value,
  onChange,
  onBlur,
  placeholder,
  autoComplete,
  maxLength,
  required,
  disabled,
  error,
  hint,
  labelRight,
}: AuthPasswordFieldProps) {
  const [visible, setVisible] = useState(false);
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const hasError = Boolean(error);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <Label
          htmlFor={id}
          className="font-clash text-[14px] font-medium text-[var(--fh-text)]"
        >
          {label}
        </Label>
        {labelRight}
      </div>

      <div className="relative">
        <Input
          id={id}
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={(event: ChangeEvent<HTMLInputElement>) =>
            onChange(event.target.value)
          }
          onBlur={onBlur}
          placeholder={placeholder}
          autoComplete={autoComplete}
          maxLength={maxLength}
          required={required}
          disabled={disabled}
          aria-invalid={hasError}
          aria-describedby={hasError ? errorId : hint ? hintId : undefined}
          className={cn(
            'font-inter-tight h-[50px] rounded-[14px] border border-[var(--fh-border)] bg-[var(--fh-surface-input)] pr-11 pl-4 text-[15px] text-[var(--fh-text)] shadow-none transition-colors placeholder:text-[var(--fh-text-muted)] focus-visible:border-[#C35439] focus-visible:bg-[var(--fh-surface)] focus-visible:ring-0',
            hasError && 'border-[#C35439] focus-visible:border-[#C35439]',
          )}
        />
        <button
          type="button"
          onClick={() => setVisible((prev) => !prev)}
          disabled={disabled}
          aria-label={visible ? 'Hide password' : 'Show password'}
          aria-pressed={visible}
          className="absolute inset-y-1.5 right-1.5 flex w-9 cursor-pointer items-center justify-center rounded-xl text-[var(--fh-text-muted)] transition-colors hover:text-[var(--fh-text)] focus-visible:outline-2 focus-visible:outline-[#C35439]"
        >
          {visible ? (
            <EyeOff className="size-4" aria-hidden="true" />
          ) : (
            <Eye className="size-4" aria-hidden="true" />
          )}
        </button>
      </div>

      {hasError ? (
        <p
          id={errorId}
          className="font-inter-tight text-xs leading-5 text-[#C35439] dark:text-[#FF8A70]"
          role="alert"
        >
          {error}
        </p>
      ) : hint ? (
        <p
          id={hintId}
          className="font-inter-tight text-xs leading-5 text-[var(--fh-text-muted)]"
        >
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function AuthAlertBanner({
  message,
  action,
}: {
  message: string;
  action?: React.ReactNode;
}) {
  return (
    <div
      role="alert"
      aria-live="polite"
      className="flex flex-col gap-2 rounded-[16px] border border-[#C35439]/30 bg-[#C35439]/10 px-4 py-3 text-sm text-[#9E351D] dark:text-[#FF9D87]"
    >
      <div className="flex items-start gap-2.5">
        <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <span className="font-inter-tight leading-5">{message}</span>
      </div>
      {action ? <div className="pl-6.5">{action}</div> : null}
    </div>
  );
}
