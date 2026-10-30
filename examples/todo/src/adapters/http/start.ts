import { serve } from '@hono/node-server';
import { createTodoApp } from './app.js';
import { openTodoDb } from '../sqlite/todoDb.js';

const port = Number(process.env.PORT ?? 3000);
const dbPath = process.env.TODO_DB ?? 'todo.sqlite';
const { app } = createTodoApp(openTodoDb(dbPath));

serve({ fetch: app.fetch, port }, (info) => {
    console.log(`todo api listening on http://localhost:${info.port} (db=${dbPath})`);
});
