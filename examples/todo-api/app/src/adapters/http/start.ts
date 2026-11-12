import { serve } from '@hono/node-server';
import { createTodoApp } from './app.js';
import { createPassthroughTodoGateways } from '../sqlite/gateways.js';
import { openTodoDb } from '../sqlite/todoDb.js';

const port = Number(process.env.PORT ?? 3000);
const dbPath = process.env.TODO_DB ?? 'todo.sqlite';
const enableDevExecute = process.env.TODO_DEV_EXECUTE === '1';
const passthroughGateways = process.env.TODO_GATEWAY_PASSTHROUGH === '1';
const { app } = createTodoApp(
    openTodoDb(
        dbPath,
        passthroughGateways ? { gateways: createPassthroughTodoGateways() } : undefined
    ),
    { enableDevExecute, dbPath }
);

serve({ fetch: app.fetch, port, hostname: '127.0.0.1' }, (info) => {
    const mode = enableDevExecute ? 'dev-execute=on' : 'dev-execute=off';
    const gw = passthroughGateways ? 'gateways=passthrough' : 'gateways=live';
    console.log(
        `todo api listening on http://127.0.0.1:${info.port} (db=${dbPath}, ${mode}, ${gw})`
    );
});
