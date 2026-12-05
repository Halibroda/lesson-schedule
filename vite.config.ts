import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  // Тести правил потребують емулятора й запускаються окремо (npm run test:rules).
  test: { include: ['src/**/*.test.ts'] },
});
