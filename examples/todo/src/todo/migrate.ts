import type { CreateTodoBagV1, CreateTodoBagV2 } from '../generated/todo/todoTypes.js';
import { MODULE_VERSION } from '../generated/todo/todoTypes.js';

export function migrateCreateTodoBag(bag: CreateTodoBagV1): CreateTodoBagV2 {
    return {
        id: bag.id,
        timestamp: bag.timestamp,
        version: MODULE_VERSION,
        description: bag.description,
        createdAt: bag.createdAt,
        todoId: bag.todoId,
        done: bag.done
    };
}

export function migrateBag(
    command: string,
    version: string,
    bag: object
): { command: string; bag: object } {
    if (command === 'createTodo' && version === 'v1') {
        return {
            command,
            bag: migrateCreateTodoBag(bag as CreateTodoBagV1)
        };
    }
    return { command, bag };
}
