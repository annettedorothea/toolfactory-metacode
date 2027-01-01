import http from 'node:http';
import { createHealthApp } from './app.js';

const port = Number(process.env.PORT ?? 3000);
const enableDevExecute = process.env.HEALTH_DEV_EXECUTE === '1';
const { app } = createHealthApp({ enableDevExecute });

http.createServer(app).listen(port, '127.0.0.1', () => {
    const mode = enableDevExecute ? 'dev-execute=on' : 'dev-execute=off';
    console.log(`health api listening on http://127.0.0.1:${port} (${mode})`);
});
