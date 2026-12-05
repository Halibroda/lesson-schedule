import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  // Rules tests need an emulator and run separately (npm run test:rules).
  test: { include: ['src/**/*.test.ts'] },
});
