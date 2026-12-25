import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTypescript from 'eslint-config-next/typescript';

const config = [
  ...nextVitals,
  ...nextTypescript,
  { ignores: ['.next/**', 'android/**', 'out/**', 'data/**', 'playwright-report/**', 'test-results/**', 'next-env.d.ts'] },
  { files: ['test/**'], rules: { '@typescript-eslint/no-explicit-any': 'off' } },
];

export default config;
