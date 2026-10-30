import type Database from 'better-sqlite3';
import type { TodoEffects } from '../../generated/todo/todoEffects.js';

export function createTodoEffects(db: Database.Database): TodoEffects {
    return {
        async addTodo(args) {
            db.prepare(
                `INSERT INTO todos (todo_id, description, done, category_id, created_at)
                 VALUES (?, ?, ?, ?, ?)`
            ).run(
                args.todoId,
                args.description,
                args.done ? 1 : 0,
                args.categoryId ?? null,
                args.createdAt
            );
            return {
                todoId: args.todoId,
                description: args.description,
                done: args.done,
                createdAt: args.createdAt,
                ...(args.categoryId !== undefined ? { categoryId: args.categoryId } : {})
            };
        },
        async addCategory(args) {
            db.prepare(`INSERT INTO categories (category_id, description) VALUES (?, ?)`).run(
                args.categoryId,
                args.description
            );
            return { categoryId: args.categoryId, description: args.description };
        }
    };
}
