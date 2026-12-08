import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Tests never use the developer's .env; they run as the test environment.
    env: { APP_ENV: 'test' },
  },
});
