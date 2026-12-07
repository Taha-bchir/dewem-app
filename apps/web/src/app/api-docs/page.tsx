import type { Metadata } from 'next';
import { SwaggerUi } from '@/components/openapi/swagger-ui';
import { ThemeToggle } from '@/components/theme-toggle';

export const metadata: Metadata = {
  title: 'API Documentation | Dewem',
  description: 'Interactive OpenAPI documentation for the Dewem API.',
};

export default function ApiDocsPage() {
  return (
    <main className="min-h-screen">
      <header className="border-dewem-border border-b bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-5 sm:px-8">
          <a
            className="focus-visible:outline-dewem-teal flex items-center gap-3 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4"
            href="/"
          >
            <span className="bg-dewem-ink grid size-9 place-items-center rounded-lg text-sm font-bold text-white">
              F
            </span>
            <span className="text-dewem-ink font-semibold tracking-tight">
              Dewem
            </span>
          </a>
          <div className="flex items-center gap-4">
            <ThemeToggle />
            <a
              className="text-dewem-muted hover:text-dewem-teal focus-visible:outline-dewem-teal text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-4"
              href="/"
            >
              Back to home
            </a>
          </div>
        </div>
      </header>
      <section className="mx-auto max-w-6xl px-2 py-6 sm:px-8 sm:py-10">
        <div className="mb-5 px-3 sm:px-0">
          <p className="text-dewem-teal text-sm font-medium">Developer tools</p>
          <h1 className="text-dewem-ink mt-1 text-2xl font-semibold tracking-tight">
            API documentation
          </h1>
          <p className="text-dewem-muted mt-2 text-sm leading-6">
            Explore the documented HTTP endpoints and response contracts.
          </p>
        </div>
        <div className="api-documentation border-dewem-border overflow-hidden rounded-2xl border bg-white p-2 shadow-sm sm:p-5">
          <SwaggerUi />
        </div>
      </section>
    </main>
  );
}
