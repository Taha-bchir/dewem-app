import type { Metadata } from 'next';
import Link from 'next/link';
import { DawemLogo } from '@/components/dawem-logo';
import { SwaggerUi } from '@/components/openapi/swagger-ui';
import { ThemeToggle } from '@/components/theme-toggle';

export const metadata: Metadata = {
  title: 'API Documentation | Dewem',
  description: 'Interactive OpenAPI documentation for the Dewem API.',
};

export default function ApiDocsPage() {
  return (
    <main className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border bg-background">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-5 sm:px-8">
          <Link
            className="focus-visible:outline-ring flex items-center gap-3 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4"
            href="/"
            aria-label="DAWEM home"
          >
            <DawemLogo className="h-9 w-auto" />
          </Link>
          <div className="flex items-center gap-4">
            <ThemeToggle />
            <a
              className="text-muted-foreground text-sm font-medium transition-colors hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-4"
              href="/"
            >
              Back to home
            </a>
          </div>
        </div>
      </header>
      <section className="mx-auto max-w-6xl px-2 py-6 sm:px-8 sm:py-10">
        <div className="mb-5 px-3 sm:px-0">
          <p className="text-primary text-sm font-medium">Developer tools</p>
          <h1 className="text-foreground mt-1 text-2xl font-semibold tracking-tight">
            API documentation
          </h1>
          <p className="text-muted-foreground mt-2 text-sm leading-6">
            Explore the documented HTTP endpoints and response contracts.
          </p>
        </div>
        <div className="api-documentation overflow-hidden rounded-2xl border border-border bg-card p-2 shadow-sm sm:p-5">
          <SwaggerUi />
        </div>
      </section>
    </main>
  );
}
