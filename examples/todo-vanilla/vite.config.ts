import { defineConfig } from 'vite';

export default defineConfig({
    appType: 'spa',
    server: {
        port: 5175,
        proxy: {
            '/api': {
                target: process.env.TODO_API_URL || 'http://localhost:3000',
                changeOrigin: true
            }
        }
    }
});
