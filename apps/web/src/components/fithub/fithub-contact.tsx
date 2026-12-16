'use client';

import { useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Mail, MapPin, Phone, CheckCircle2 } from 'lucide-react';

import { FithubFooter } from './fithub-cta-footer';
import {
  DotGridBackground,
  FITHUB_EASE,
  RollButton,
  WordReveal,
} from './fithub-motion';
import { FithubNavbar } from './fithub-navbar';

const SERVICE_OPTIONS = [
  'Body Transformation',
  'Private Coaching (Ultimate)',
  'Plus Membership',
  'Smart Nutrition Plan',
  'General Support',
] as const;

type FieldErrors = {
  fullName?: string;
  email?: string;
  service?: string;
};

export function FithubContactPage() {
  const prefersReduced = useReducedMotion();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [service, setService] = useState('');
  const [message, setMessage] = useState('');

  const [touched, setTouched] = useState<{
    fullName?: boolean;
    email?: boolean;
    service?: boolean;
  }>({});
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const nameRef = useRef<HTMLInputElement | null>(null);
  const emailRef = useRef<HTMLInputElement | null>(null);
  const serviceRef = useRef<HTMLSelectElement | null>(null);

  const validateField = (
    field: keyof FieldErrors,
    value: string,
  ): string | undefined => {
    const trimmed = value.trim();
    if (field === 'fullName') {
      return trimmed.length === 0 ? 'Please enter your full name.' : undefined;
    }
    if (field === 'email') {
      if (trimmed.length === 0) return 'Please enter your email address.';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
        return 'Please enter a valid email address.';
      }
      return undefined;
    }
    if (field === 'service') {
      return trimmed.length === 0 ? 'Please choose a service.' : undefined;
    }
    return undefined;
  };

  const handleBlur = (field: keyof FieldErrors, value: string) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    setErrors((prev) => ({ ...prev, [field]: validateField(field, value) }));
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const nextErrors: FieldErrors = {
      fullName: validateField('fullName', fullName),
      email: validateField('email', email),
      service: validateField('service', service),
    };

    setTouched({ fullName: true, email: true, service: true });
    setErrors(nextErrors);

    if (nextErrors.fullName) {
      nameRef.current?.focus();
      return;
    }
    if (nextErrors.email) {
      emailRef.current?.focus();
      return;
    }
    if (nextErrors.service) {
      serviceRef.current?.focus();
      return;
    }

    setSubmitting(true);
    window.setTimeout(() => {
      setSubmitting(false);
      setSubmitted(true);
    }, 350);
  };

  return (
    <div className="fithub-root min-h-svh overflow-x-clip">
      <FithubNavbar />

      <main>
        {/* Top Hero Banner */}
        <section className="relative overflow-hidden bg-[var(--fh-surface)] px-5 pt-[148px] pb-[72px] transition-colors duration-300 md:px-[30px] md:pt-[186px] md:pb-[96px]">
          <div
            aria-hidden="true"
            className="fithub-warm-gradient pointer-events-none absolute inset-0 opacity-85 [mask-image:linear-gradient(to_bottom,transparent_0%,black_25%,black_80%,transparent_100%)]"
          />

          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 60 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, ease: FITHUB_EASE }}
            className="relative z-10 mx-auto flex max-w-[760px] flex-col items-center text-center"
          >
            <span className="font-inter-tight inline-flex items-center justify-center rounded-[50px] border border-transparent bg-[var(--fh-surface)] px-[24px] py-[10px] text-[16px] leading-[24px] font-normal text-[var(--fh-text)] shadow-[0_2px_12px_rgba(0,0,0,0.04)] dark:border-white/10">
              Contact
            </span>
            <h1 className="font-clash mt-5 text-[38px] leading-[1.18] font-medium text-[var(--fh-text)] md:text-[50px] xl:text-[62px] xl:leading-[74.4px]">
              <WordReveal text="Contact Us" trigger="mount" />
            </h1>
            <p className="font-inter-tight mt-4 max-w-[520px] text-[16px] leading-[24px] font-normal text-[var(--fh-text-secondary)]">
              Need support or want to learn more? Get in touch and we’ll respond
              as soon as possible.
            </p>
          </motion.div>
        </section>

        {/* Contact Grid over Interactive Dot-Grid */}
        <DotGridBackground>
          <section className="px-5 py-[64px] md:px-[30px] md:py-[96px]">
            <div className="mx-auto grid max-w-[1320px] grid-cols-1 items-start gap-10 lg:grid-cols-[1fr_minmax(0,754px)] lg:gap-12">
              {/* Left Info Column */}
              <motion.div
                initial={prefersReduced ? false : { opacity: 0, y: 36 }}
                whileInView={prefersReduced ? undefined : { opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.75, ease: FITHUB_EASE }}
                className="space-y-8"
              >
                <div>
                  <h2 className="font-clash text-[32px] leading-[38.4px] font-medium text-[var(--fh-text)] sm:text-[42px] sm:leading-[52px]">
                    Let&apos;s Talk · تواصل معانا
                  </h2>
                  <p className="font-inter-tight mt-3 max-w-[400px] text-[16px] leading-[24px] font-normal text-[var(--fh-text-secondary)]">
                    Have questions about Dewem, coaching plans, or support?
                    We’re here to help.
                  </p>
                </div>

                <div className="flex flex-col gap-5">
                  <a
                    href="tel:+21671240890"
                    className="group flex items-center gap-4 rounded-[20px] border border-transparent bg-[var(--fh-surface)] p-5 shadow-[0_4px_24px_rgba(0,0,0,0.02)] transition-all duration-200 hover:-translate-y-0.5 dark:border-white/10"
                  >
                    <span className="flex size-12 shrink-0 items-center justify-center rounded-[12px] bg-[var(--fh-surface-muted)] text-[#C35439]">
                      <Phone className="size-5" aria-hidden="true" />
                    </span>
                    <span className="font-clash text-[18px] font-medium text-[var(--fh-text)] transition-colors group-hover:text-[#C35439]">
                      +216 71 240 890
                    </span>
                  </a>

                  <a
                    href="mailto:contact@dewem.tn"
                    className="group flex items-center gap-4 rounded-[20px] border border-transparent bg-[var(--fh-surface)] p-5 shadow-[0_4px_24px_rgba(0,0,0,0.02)] transition-all duration-200 hover:-translate-y-0.5 dark:border-white/10"
                  >
                    <span className="flex size-12 shrink-0 items-center justify-center rounded-[12px] bg-[var(--fh-surface-muted)] text-[#C35439]">
                      <Mail className="size-5" aria-hidden="true" />
                    </span>
                    <span className="font-clash text-[18px] font-medium text-[var(--fh-text)] transition-colors group-hover:text-[#C35439]">
                      contact@dewem.tn
                    </span>
                  </a>

                  <div className="flex items-center gap-4 rounded-[20px] border border-transparent bg-[var(--fh-surface)] p-5 shadow-[0_4px_24px_rgba(0,0,0,0.02)] transition-colors duration-300 dark:border-white/10">
                    <span className="flex size-12 shrink-0 items-center justify-center rounded-[12px] bg-[var(--fh-surface-muted)] text-[#C35439]">
                      <MapPin className="size-5" aria-hidden="true" />
                    </span>
                    <span className="font-clash text-[18px] font-medium text-[var(--fh-text)]">
                      Les Berges du Lac, Tunis, Tunisia
                    </span>
                  </div>
                </div>
              </motion.div>

              {/* Right Form Card */}
              <motion.div
                initial={prefersReduced ? false : { opacity: 0, y: 40 }}
                whileInView={prefersReduced ? undefined : { opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.75, delay: 0.1, ease: FITHUB_EASE }}
                className="rounded-[30px] border border-transparent bg-[var(--fh-surface)] p-7 shadow-[0_6px_30px_rgba(0,0,0,0.025)] transition-colors duration-300 dark:border-white/10 sm:p-10"
              >
                <h2
                  id="contact-form-heading"
                  className="font-clash text-[28px] leading-[36px] font-medium text-[var(--fh-text)] sm:text-[32px] sm:leading-[38.4px]"
                >
                  Drop Us a Message
                </h2>
                <p className="font-inter-tight mt-2 text-[16px] leading-[24px] font-normal text-[var(--fh-text-secondary)]">
                  Tell us how we can help and we’ll get back to you shortly.
                </p>

                {submitted ? (
                  <div
                    role="status"
                    aria-live="polite"
                    className="mt-8 flex flex-col items-start gap-4 rounded-[20px] bg-[var(--fh-surface-muted)] p-6"
                  >
                    <div className="flex items-center gap-3 text-[#2FAD61]">
                      <CheckCircle2 className="size-6 shrink-0" aria-hidden="true" />
                      <h3 className="font-clash text-[22px] font-medium text-[var(--fh-text)]">
                        Message received
                      </h3>
                    </div>
                    <p className="font-inter-tight text-[16px] leading-[24px] text-[var(--fh-text-secondary)]">
                      Thanks, {fullName}. We&apos;ve received your inquiry about{' '}
                      <span className="font-medium text-[var(--fh-text)]">
                        {service}
                      </span>{' '}
                      and will reply to{' '}
                      <span className="font-medium text-[var(--fh-text)]">
                        {email}
                      </span>{' '}
                      shortly.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSubmitted(false);
                        setFullName('');
                        setEmail('');
                        setService('');
                        setMessage('');
                        setTouched({});
                        setErrors({});
                      }}
                      className="font-clash cursor-pointer text-[16px] font-medium text-[#C35439] hover:underline"
                    >
                      Send another message
                    </button>
                  </div>
                ) : (
                  <form
                    aria-labelledby="contact-form-heading"
                    noValidate
                    onSubmit={handleSubmit}
                    className="mt-8 space-y-5"
                  >
                    <div>
                      <label
                        htmlFor="contact-full-name"
                        className="font-clash mb-2 block text-[15px] font-medium text-[var(--fh-text)]"
                      >
                        Full Name<span aria-hidden="true">*</span>
                      </label>
                      <input
                        ref={nameRef}
                        id="contact-full-name"
                        name="fullName"
                        type="text"
                        required
                        autoComplete="name"
                        enterKeyHint="next"
                        placeholder="Amine Ben Salah"
                        value={fullName}
                        aria-invalid={Boolean(
                          touched.fullName && errors.fullName,
                        )}
                        aria-describedby={
                          touched.fullName && errors.fullName
                            ? 'contact-name-error'
                            : undefined
                        }
                        onBlur={(e) => handleBlur('fullName', e.target.value)}
                        onChange={(e) => {
                          const next = e.target.value;
                          setFullName(next);
                          if (touched.fullName) {
                            setErrors((prev) => ({
                              ...prev,
                              fullName: validateField('fullName', next),
                            }));
                          }
                        }}
                        className="font-inter-tight min-h-[52px] w-full rounded-[14px] border border-[var(--fh-border)] bg-[var(--fh-surface-input)] px-4 py-3 text-[16px] text-[var(--fh-text)] placeholder:text-[var(--fh-text-muted)] focus:border-[#C35439] focus:bg-[var(--fh-surface)] focus:outline-none"
                      />
                      {touched.fullName && errors.fullName ? (
                        <p
                          id="contact-name-error"
                          className="mt-1.5 text-sm text-[#C35439]"
                        >
                          {errors.fullName}
                        </p>
                      ) : null}
                    </div>

                    <div>
                      <label
                        htmlFor="contact-email"
                        className="font-clash mb-2 block text-[15px] font-medium text-[var(--fh-text)]"
                      >
                        Email Address<span aria-hidden="true">*</span>
                      </label>
                      <input
                        ref={emailRef}
                        id="contact-email"
                        name="email"
                        type="email"
                        required
                        autoComplete="email"
                        autoCorrect="off"
                        autoCapitalize="none"
                        spellCheck={false}
                        enterKeyHint="next"
                        placeholder="Enter your email"
                        value={email}
                        aria-invalid={Boolean(touched.email && errors.email)}
                        aria-describedby={
                          touched.email && errors.email
                            ? 'contact-email-error'
                            : undefined
                        }
                        onBlur={(e) => handleBlur('email', e.target.value)}
                        onChange={(e) => {
                          const next = e.target.value;
                          setEmail(next);
                          if (touched.email) {
                            setErrors((prev) => ({
                              ...prev,
                              email: validateField('email', next),
                            }));
                          }
                        }}
                        className="font-inter-tight min-h-[52px] w-full rounded-[14px] border border-[var(--fh-border)] bg-[var(--fh-surface-input)] px-4 py-3 text-[16px] text-[var(--fh-text)] placeholder:text-[var(--fh-text-muted)] focus:border-[#C35439] focus:bg-[var(--fh-surface)] focus:outline-none"
                      />
                      {touched.email && errors.email ? (
                        <p
                          id="contact-email-error"
                          className="mt-1.5 text-sm text-[#C35439]"
                        >
                          {errors.email}
                        </p>
                      ) : null}
                    </div>

                    <div>
                      <label
                        htmlFor="contact-service"
                        className="font-clash mb-2 block text-[15px] font-medium text-[var(--fh-text)]"
                      >
                        Choose a Service<span aria-hidden="true">*</span>
                      </label>
                      <div className="relative">
                        <select
                          ref={serviceRef}
                          id="contact-service"
                          name="service"
                          required
                          value={service}
                          aria-invalid={Boolean(
                            touched.service && errors.service,
                          )}
                          aria-describedby={
                            touched.service && errors.service
                              ? 'contact-service-error'
                              : undefined
                          }
                          onBlur={(e) => handleBlur('service', e.target.value)}
                          onChange={(e) => {
                            const next = e.target.value;
                            setService(next);
                            if (touched.service) {
                              setErrors((prev) => ({
                                ...prev,
                                service: validateField('service', next),
                              }));
                            }
                          }}
                          className="font-inter-tight min-h-[52px] w-full appearance-none rounded-[14px] border border-[var(--fh-border)] bg-[var(--fh-surface-input)] px-4 py-3 pr-10 text-[16px] text-[var(--fh-text)] focus:border-[#C35439] focus:bg-[var(--fh-surface)] focus:outline-none"
                        >
                          <option value="" disabled>
                            Choose a Service
                          </option>
                          {SERVICE_OPTIONS.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-[var(--fh-text-muted)]"
                        >
                          <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            className="size-5"
                          >
                            <path
                              d="M6 9L12 15L18 9"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        </span>
                      </div>
                      {touched.service && errors.service ? (
                        <p
                          id="contact-service-error"
                          className="mt-1.5 text-sm text-[#C35439]"
                        >
                          {errors.service}
                        </p>
                      ) : null}
                    </div>

                    <div>
                      <label
                        htmlFor="contact-message"
                        className="font-clash mb-2 block text-[15px] font-medium text-[var(--fh-text)]"
                      >
                        Message
                      </label>
                      <textarea
                        id="contact-message"
                        name="message"
                        rows={4}
                        placeholder="Message - Tell us what you need help with"
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        className="font-inter-tight min-h-[120px] w-full rounded-[14px] border border-[var(--fh-border)] bg-[var(--fh-surface-input)] px-4 py-3 text-[16px] text-[var(--fh-text)] placeholder:text-[var(--fh-text-muted)] focus:border-[#C35439] focus:bg-[var(--fh-surface)] focus:outline-none"
                      />
                    </div>

                    <div className="pt-2">
                      <RollButton
                        type="submit"
                        disabled={submitting}
                        label={submitting ? 'Sending…' : 'Get in Touch'}
                        variant="accent"
                      />
                    </div>
                  </form>
                )}
              </motion.div>
            </div>
          </section>
        </DotGridBackground>
      </main>

      <FithubFooter />
    </div>
  );
}
