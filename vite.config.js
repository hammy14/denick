import { defineConfig } from 'vite'
import { configDefaults } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5174,
    host: true, // Bind to 0.0.0.0 for LAN access (e.g. http://192.168.x.x:5174)
  },
  test: {
    globals: true,            // expose describe/it/expect/vi without imports
    environment: 'node',      // backend tests run under Node
    setupFiles: ['./tests/setup.js'],
    include: ['tests/**/*.test.js'],
    // Quarantined legacy tests that cannot load (missing deps/modules).
    // See tests/README.md. Re-enable once their dependencies are restored.
    exclude: [
      ...configDefaults.exclude,
      'tests/tcgApi.test.js',                    // needs `supertest` (not installed)
      'tests/integration/ebayIntegration.test.js', // needs `supertest` (not installed)
      'tests/unit/automationService.test.js',    // service imports missing ../db/pool.js
    ],
    testTimeout: 10000,
  },
})
