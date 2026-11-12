import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { metacodeDevExecutePlugin } from './vite-plugin-dev-execute';

const enableDevExecute = process.env.TODO_FE_DEV_EXECUTE === '1';

export default defineConfig({
    plugins: [vue(), ...(enableDevExecute ? [metacodeDevExecutePlugin()] : [])],
    appType: 'spa',
    define: {
        'import.meta.env.VITE_TODO_FE_DEV_EXECUTE': JSON.stringify(enableDevExecute ? '1' : ''),
        'import.meta.env.VITE_METACODE_SIMULATION': JSON.stringify(
            process.env.METACODE_SIMULATION === '1' ? '1' : ''
        )
    },
    server: {
        host: '127.0.0.1',
        port: Number(process.env.PORT) || 5173,
        strictPort: true,
        proxy: {
            '/api': {
                target: process.env.TODO_API_URL || 'http://localhost:3000',
                changeOrigin: true
            }
        }
    }
});
