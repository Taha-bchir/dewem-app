'use client';

import { useState } from 'react';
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
        <Label htmlFor={id} className="text-foreground text-sm font-medium">
          {label}
        </Label>
        {labelRight}
      </div>

      <Input
        id={id}
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onBlur={onBlur}
        placeholder={placeholder}
        autoComplete={autoComplete}
        maxLength={maxLength}
        required={required}
        disabled={disabled}
        aria-invalid={hasError}
        aria-describedby={hasError ? errorId : hint ? hintId : undefined}
        className={cn(
          'bg-muted/50 border-border/80 focus-visible:border-primary focus-visible:ring-primary/20 h-11 rounded-lg px-3.5 text-sm shadow-none transition-colors',
          hasError && 'border-destructive focus-visible:ring-destructive/25',
        )}
      />

      {hasError ? (
        <p
          id={errorId}
          className="text-destructive text-xs leading-5"
          role="alert"
        >
          {error}
        </p>
      ) : hint ? (
        <p id={hintId} className="text-muted-foreground text-xs leading-5">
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
        <Label htmlFor={id} className="text-foreground text-sm font-medium">
          {label}
        </Label>
        {labelRight}
      </div>

      <div className="relative">
        <Input
          id={id}
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onBlur={onBlur}
          placeholder={placeholder}
          autoComplete={autoComplete}
          maxLength={maxLength}
          required={required}
          disabled={disabled}
          aria-invalid={hasError}
          aria-describedby={hasError ? errorId : hint ? hintId : undefined}
          className={cn(
            'bg-muted/50 border-border/80 focus-visible:border-primary focus-visible:ring-primary/20 h-11 rounded-lg pl-3.5 pr-10 text-sm shadow-none transition-colors',
            hasError && 'border-destructive focus-visible:ring-destructive/25',
          )}
        />
        <button
          type="button"
          onClick={() => setVisible((prev) => !prev)}
          disabled={disabled}
          aria-label={visible ? 'Hide password' : 'Show password'}
          aria-pressed={visible}
          className="text-muted-foreground hover:text-foreground focus-visible:ring-ring absolute inset-y-1 right-1.5 flex w-8 items-center justify-center rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2"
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
          className="text-destructive text-xs leading-5"
          role="alert"
        >
          {error}
        </p>
      ) : hint ? (
        <p id={hintId} className="text-muted-foreground text-xs leading-5">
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
      className="border-destructive/25 bg-destructive/10 text-destructive flex flex-col gap-2 rounded-lg border px-3.5 py-3 text-sm"
    >
      <div className="flex items-start gap-2.5">
        <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <span className="leading-5">{message}</span>
      </div>
      {action ? <div className="pl-6.5">{action}</div> : null}
    </div>
  );
}
