import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

export default defineConfig({
    plugins: [vue()],
    appType: 'spa',
    server: {
        port: 5173,
        proxy: {
            '/api': {
                target: process.env.TODO_API_URL || 'http://localhost:3000',
                changeOrigin: true
            }
        }
    }
});
