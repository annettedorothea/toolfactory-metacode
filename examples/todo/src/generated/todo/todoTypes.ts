export type TodoItem = {
    todoId: string
    description: string
    done: boolean
    createdAt: string
};

export type BagAuto = {
    id: string
    timestamp: string
};

export type CreateCategoryBag = {
    id: string
    timestamp: string
    categoryId: string
};

export type CreateCategoryOutcome = 'success';

export type CreateTodoBag = {
    id: string
    timestamp: string
    description: string
    categoryId: string
    createdAt?: string
    todoId?: string
    done?: boolean
};

export type CreateTodoOutcome = 'success';

export type ListTodosBag = {
    id: string
    timestamp: string
    categoryId: string
    items?: TodoItem[]
};
