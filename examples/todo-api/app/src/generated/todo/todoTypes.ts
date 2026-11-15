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
    category?: Category
};

export type UpdateCategoryOutcome = 'success';

export type DeleteCategoryBag = {
    id: string
    timestamp: string
    bagVersion: string
    credential?: string
    categoryId: string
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
    done?: boolean
    ids?: string[]
    updatedDateTime?: string
};

export type ToggleAllOutcome = 'success';

export type UpdateTodoBag = {
    id: string
    timestamp: string
    bagVersion: string
    credential?: string
    todoId: string
    description: string
    dueDate?: string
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
};

export type ClearDoneOutcome = 'success';

export type GetAllTodosBag = {
    id: string
    timestamp: string
    bagVersion: string
    credential?: string
    categoryId: string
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
