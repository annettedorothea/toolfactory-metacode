import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

export default defineConfig({
    plugins: [vue()],
    appType: 'spa',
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
