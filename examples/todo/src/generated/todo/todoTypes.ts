export type TodoItem = {
    todoId: string
    description: string
    done: boolean
    createdAt: string
    categoryId?: string
};

export type Category = {
    categoryId: string
    description: string
};

export type BagAuto = {
    id: string
    timestamp: string
};

export const MODULE_VERSION = 'v2';

export type CreateCategoryBagV2 = {
    id: string
    timestamp: string
    version: string
    categoryId: string
    description: string
};

export type CreateCategoryBag = CreateCategoryBagV2;

export type CreateCategoryOutcome = 'success';

export type CreateCategoryReturnBag = {
    addCategory?: Category
};

export type CreateTodoBagV1 = {
    id: string
    timestamp: string
    version: string
    description: string
    createdAt?: string
    todoId?: string
    done?: boolean
};

export type CreateTodoBagV2 = {
    id: string
    timestamp: string
    version: string
    description: string
    categoryId?: string
    createdAt?: string
    todoId?: string
    done?: boolean
};

export type CreateTodoBag = CreateTodoBagV2;

export type CreateTodoOutcome = 'success';

export type CreateTodoReturnBag = {
    addTodo?: TodoItem
};

export type ListTodosBag = {
    id: string
    timestamp: string
    categoryId?: string
    items?: TodoItem[]
};
