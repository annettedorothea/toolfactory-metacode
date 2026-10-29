export type TodoItem = {
    id: string
    description: string
    done: boolean
    createdAt: string
};

/** Auto fields every bag always has. */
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
    done?: boolean
    todo?: TodoItem
};

export type CreateTodoOutcome = 'success';

export type NotifyCreatedBag = {
    id: string
    timestamp: string
};

export type NotifyCreatedOutcome = 'success';

export type ListTodosBag = {
    id: string
    timestamp: string
    categoryId: string
    items?: TodoItem[]
};
