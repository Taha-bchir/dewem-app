'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Field, Panel, inputClassName } from '@/components/dewem/primitives';
import { Button } from '@/components/ui/button';
import { brand } from '@/lib/brand';
import { demoToday } from '@/lib/demo/clock';
import { useDemoRole, useI18n } from '@/lib/demo/session';

type Mode = 'login' | 'register';
type FieldName =
  'fullName' | 'email' | 'dob' | 'password' | 'confirm' | 'terms';
type Errors = Partial<Record<FieldName, string>>;
type DemoRole = 'member' | 'coach' | 'admin';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;
const DEMO_ROLES: DemoRole[] = ['member', 'coach', 'admin'];
const roleHome: Record<DemoRole, string> = {
  member: '/member/dashboard',
  coach: '/coach/dashboard',
  admin: '/admin/dashboard',
};

function ageOn(birthDate: string, onDate: string): number {
  const birth = new Date(birthDate);
  const on = new Date(onDate);
  let age = on.getUTCFullYear() - birth.getUTCFullYear();
  const monthDiff = on.getUTCMonth() - birth.getUTCMonth();
  if (
    monthDiff < 0 ||
    (monthDiff === 0 && on.getUTCDate() < birth.getUTCDate())
  )
    age -= 1;
  return age;
}

export function AuthForm({ mode }: { mode: Mode }) {
  const { t } = useI18n();
  const router = useRouter();
  const { setRole } = useDemoRole();
  const [errors, setErrors] = useState<Errors>({});
  const [showPassword, setShowPassword] = useState(false);
  const isRegister = mode === 'register';

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const read = (name: string) => String(form.get(name) ?? '').trim();
    const password = String(form.get('password') ?? '');
    const next: Errors = {};

    if (!EMAIL_PATTERN.test(read('email'))) next.email = t.validation.email;
    if (isRegister) {
      if (read('fullName').length < 2) next.fullName = t.validation.nameShort;
      const dob = read('dob');
      if (!dob || Number.isNaN(Date.parse(dob)))
        next.dob = t.validation.dateInvalid;
      else if (ageOn(dob, demoToday) < brand.minimumAge)
        next.dob = t.validation.minAge;
      if (password.length < MIN_PASSWORD_LENGTH)
        next.password = t.validation.passwordMin;
      if (password !== String(form.get('confirm') ?? ''))
        next.confirm = t.validation.passwordMatch;
      if (!form.get('terms')) next.terms = t.validation.terms;
    } else if (!password) {
      next.password = t.validation.required;
    }

    setErrors(next);
    if (Object.keys(next).length > 0) return;

    const selected: DemoRole = isRegister
      ? 'member'
      : (DEMO_ROLES.find((role) => role === read('demoRole')) ?? 'member');
    setRole(selected);
    router.push(roleHome[selected]);
  };

  const errorProps = (name: FieldName) => ({
    'aria-invalid': errors[name] ? true : undefined,
    'aria-describedby': errors[name] ? `${name}-error` : undefined,
  });

  return (
    <div className="mx-auto grid w-full max-w-md gap-6 px-4 py-14">
      <div className="grid gap-2 text-center">
        <h1 className="text-balance text-2xl font-semibold tracking-tight">
          {isRegister ? t.auth.registerTitle : t.auth.signInTitle}
        </h1>
        <p className="text-muted-foreground text-pretty">
          {isRegister ? t.auth.registerBody : t.auth.signInBody}
        </p>
      </div>

      <form
        noValidate
        onSubmit={handleSubmit}
        className="border-border bg-card grid gap-4 rounded-2xl border p-6"
      >
        {isRegister && (
          <>
            <Field
              id="fullName"
              label={t.auth.fullName}
              error={errors.fullName}
            >
              <input
                id="fullName"
                name="fullName"
                autoComplete="name"
                className={inputClassName}
                {...errorProps('fullName')}
              />
            </Field>
            <Field id="dob" label={t.auth.dateOfBirth} error={errors.dob}>
              <input
                id="dob"
                name="dob"
                type="date"
                className={inputClassName}
                {...errorProps('dob')}
              />
            </Field>
          </>
        )}

        <Field id="email" label={t.auth.email} error={errors.email}>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            className={inputClassName}
            {...errorProps('email')}
          />
        </Field>

        <Field id="password" label={t.auth.password} error={errors.password}>
          <div className="flex gap-2">
            <input
              id="password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete={isRegister ? 'new-password' : 'current-password'}
              className={inputClassName}
              {...errorProps('password')}
            />
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowPassword((value) => !value)}
              aria-pressed={showPassword}
              aria-label={
                showPassword ? t.auth.hidePassword : t.auth.showPassword
              }
            >
              {showPassword ? t.auth.hidePassword : t.auth.showPassword}
            </Button>
          </div>
        </Field>

        {isRegister && (
          <>
            <Field
              id="confirm"
              label={t.auth.confirmPassword}
              error={errors.confirm}
            >
              <input
                id="confirm"
                name="confirm"
                type="password"
                autoComplete="new-password"
                className={inputClassName}
                {...errorProps('confirm')}
              />
            </Field>
            <div className="grid gap-1">
              <label className="flex items-start gap-2 text-sm">
                <input
                  name="terms"
                  type="checkbox"
                  className="mt-1 size-4 accent-[var(--primary)]"
                  aria-invalid={errors.terms ? true : undefined}
                  aria-describedby={errors.terms ? 'terms-error' : undefined}
                />
                <span>{t.auth.acceptTerms}</span>
              </label>
              {errors.terms && (
                <p id="terms-error" role="alert" className="text-error text-sm">
                  {errors.terms}
                </p>
              )}
            </div>
            <p className="text-muted-foreground text-xs">{t.auth.ageNotice}</p>
          </>
        )}

        {!isRegister && (
          <Field id="demoRole" label={t.auth.demoRoleLabel}>
            <select
              id="demoRole"
              name="demoRole"
              defaultValue="member"
              className={inputClassName}
            >
              {DEMO_ROLES.map((role) => (
                <option key={role} value={role}>
                  {t.roles[role]}
                </option>
              ))}
            </select>
          </Field>
        )}

        <Button type="submit" className="w-full">
          {isRegister ? t.auth.submitRegister : t.auth.submitSignIn}
        </Button>
      </form>

      <Panel title={t.auth.demoAccount} description={t.auth.demoAccountBody}>
        <p className="text-muted-foreground text-sm">{t.auth.providerNotice}</p>
      </Panel>

      <p className="text-muted-foreground text-center text-sm">
        {isRegister ? t.auth.haveAccount : t.auth.noAccount}{' '}
        <Link
          href={isRegister ? '/login' : '/register'}
          className="text-primary font-medium underline-offset-4 hover:underline"
        >
          {isRegister ? t.auth.submitSignIn : t.nav.register}
        </Link>
      </p>
    </div>
  );
}
