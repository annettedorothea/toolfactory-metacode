export type Category = {
    categoryId: string
    name: string
};

export type Todo = {
    id: string
    description: string
    done: boolean
    createdDateTime: string
    updatedDateTime?: string
    dueDate?: string
    assignee?: string
    categoryId: string
};

export type TodoItem = {
    id: string
    description: string
    done: boolean
    createdDateTime: string
    dueDate?: string
    assignee?: string
    dueStatus: string
};

export type CategoryByNameResult = {
    found: boolean
    category?: Category
};

export type CatchError = {
    message: string
    status?: number
    kind?: string
    code?: string
};

export type BagAuto = {
    id: string
    timestamp: string
    credential?: string
};

export const BAG_VERSION = 'v1';

export type CreateCategoryBag = {
    id: string
    timestamp: string
    bagVersion: string
    credential?: string
    name: string
    nameTaken?: boolean
    category?: Category
};

export type CreateCategoryOutcome = 'success';

export type UpdateCategoryBag = {
    id: string
    timestamp: string
    bagVersion: string
    credential?: string
    categoryId: string
    name: string
    categoryExists?: boolean
    existingByName?: CategoryByNameResult
    category?: Category
};

export type UpdateCategoryOutcome = 'success';

export type DeleteCategoryBag = {
    id: string
    timestamp: string
    bagVersion: string
    credential?: string
    categoryId: string
    categoryExists?: boolean
};

export type DeleteCategoryOutcome = 'success';

export type NotifyTodoCreatedBag = {
    id: string
    timestamp: string
    bagVersion: string
    credential?: string
    description: string
};

export type NotifyTodoCreatedOutcome = 'success';

export type CreateTodoBag = {
    id: string
    timestamp: string
    bagVersion: string
    credential?: string
    description: string
    categoryId: string
    dueDate?: string
    assignee?: string
    categoryExists?: boolean
    done?: boolean
    createdDateTime?: string
    todo?: Todo
};

export type CreateTodoOutcome = 'success';

export type ToggleTodoBag = {
    id: string
    timestamp: string
    bagVersion: string
    credential?: string
    todoId: string
    todoExists?: boolean
    currentlyDone?: boolean
    done?: boolean
    updatedDateTime?: string
    todo?: Todo
};

export type ToggleTodoOutcome = 'success';

export type ToggleAllBag = {
    id: string
    timestamp: string
    bagVersion: string
    credential?: string
    categoryId: string
    categoryExists?: boolean
    todos?: Todo[]
    updatedDateTime?: string
};

export type ToggleAllOutcome = 'completeOpen' | 'reopenAll';

export type UpdateTodoBag = {
    id: string
    timestamp: string
    bagVersion: string
    credential?: string
    todoId: string
    description: string
    dueDate?: string
    todoExists?: boolean
    updatedDateTime?: string
};

export type UpdateTodoOutcome = 'success';

export type DeleteTodoBag = {
    id: string
    timestamp: string
    bagVersion: string
    credential?: string
    todoId: string
};

export type DeleteTodoOutcome = 'success';

export type ClearDoneBag = {
    id: string
    timestamp: string
    bagVersion: string
    credential?: string
    categoryId: string
    categoryExists?: boolean
};

export type ClearDoneOutcome = 'success';

export type GetAllTodosBag = {
    id: string
    timestamp: string
    bagVersion: string
    credential?: string
    categoryId: string
    categoryExists?: boolean
    items?: TodoItem[]
    todoList?: TodoItem[]
};

export type GetAllCategoriesBag = {
    id: string
    timestamp: string
    bagVersion: string
    credential?: string
    categories?: Category[]
};

export type GetUserNamesBag = {
    id: string
    timestamp: string
    bagVersion: string
    credential?: string
    names?: string[]
};
