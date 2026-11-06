import eslint from '@eslint/js';
import eslintConfigPrettier from 'eslint-config-prettier';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
    eslint.configs.recommended,
    ...tseslint.configs.recommended,
    eslintConfigPrettier,
    {
        ignores: [
            '**/out/**',
            '**/dist/**',
            '**/node_modules/**',
            '**/playwright-report/**',
            '**/test-results/**',
            'language/src/generated/**',
            'examples/**/src/generated/**',
            'extension/examples/**',
            'extension/syntaxes/**',
            '**/*.cjs',
            '**/*.tsbuildinfo'
        ]
    },
    {
        files: ['**/*.{ts,js,mjs}'],
        languageOptions: {
            globals: {
                ...globals.node
            }
        },
        rules: {
            '@typescript-eslint/no-unused-vars': [
                'error',
                {
                    argsIgnorePattern: '^_',
                    varsIgnorePattern: '^_'
                }
            ],
            '@typescript-eslint/no-explicit-any': 'off',
            'no-empty': ['error', { allowEmptyCatch: true }]
        }
    }
);
