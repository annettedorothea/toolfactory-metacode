import { defineConfig } from 'vite';

export default defineConfig({
    appType: 'spa',
    server: {
        host: '127.0.0.1',
        port: Number(process.env.PORT) || 5183,
        strictPort: true,
        proxy: {
            '/api': {
                target: process.env.HEALTH_API_URL || 'http://localhost:3000',
                changeOrigin: true
            }
        }
    }
});
