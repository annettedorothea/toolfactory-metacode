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
    operation: string,
    version: string,
    bag: object
): { operation: string; bag: object } {
    if (operation === 'createTodo' && version === 'v1') {
        return {
            operation,
            bag: migrateCreateTodoBag(bag as CreateTodoBagV1)
        };
    }
    return { operation, bag };
}
