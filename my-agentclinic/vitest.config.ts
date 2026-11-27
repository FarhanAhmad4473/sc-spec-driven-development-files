import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['tests/**/*.test.{ts,tsx}'],
    // Tests use a fresh in-memory database, never the real data/agentclinic.db.
    env: { DB_PATH: ':memory:' },
  },
})
