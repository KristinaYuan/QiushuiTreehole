import js from '@eslint/js';
import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';

export default defineConfig([
    js.configs.recommended,
    {
        files: ['**/*.{ts,tsx}'],
        extends: [tseslint.configs.recommended],
    },
    {
        files: ['src/**/*.{ts,tsx}'],
        rules: {
            'no-restricted-globals': [
                'error',
                { globals: ['alert', 'confirm', 'prompt'], checkGlobalObject: true },
            ],
        },
    },
]);
