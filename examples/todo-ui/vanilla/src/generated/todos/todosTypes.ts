export type TodoItem = {
    id: string
    description: string
    done: boolean
    createdDateTime: string
    dueDate?: string
    assignee?: string
    dueStatus: string
    canMutate: boolean
};

export type UserNamesResult = {
    names: string[]
};

export type TodoListResult = {
    found: boolean
    todoList: TodoItem[]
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

export type ReloadTodosBag = {
    id: string
    timestamp: string
    bagVersion: string
    credential?: string
    categoryId?: string
    categoryName?: string
    filter?: string
    todosResult?: TodoListResult
    todoList?: TodoItem[]
    error?: CatchError
};

export type ReloadTodosOutcome = 'ok';

export type LoadUserNamesBag = {
    id: string
    timestamp: string
    bagVersion: string
    credential?: string
    userNamesResult?: UserNamesResult
    names?: string[]
    error?: CatchError
};

export type LoadUserNamesOutcome = 'ok';

export type NewTodoChangedBag = {
    id: string
    timestamp: string
    bagVersion: string
    credential?: string
    value: string
};

export type NewTodoChangedOutcome = 'success';

export type NewTodoDueDateChangedBag = {
    id: string
    timestamp: string
    bagVersion: string
    credential?: string
    value: string
};

export type NewTodoDueDateChangedOutcome = 'success';

export type NewTodoAssigneeChangedBag = {
    id: string
    timestamp: string
    bagVersion: string
    credential?: string
    value: string
};

export type NewTodoAssigneeChangedOutcome = 'success';

export type NewTodoKeyPressedBag = {
    id: string
    timestamp: string
    bagVersion: string
    credential?: string
    keyCode: number
};

export type NewTodoKeyPressedOutcome = 'esc' | 'other';

export type CreateTodoBag = {
    id: string
    timestamp: string
    bagVersion: string
    credential?: string
    description?: string
    dueDate?: string
    assignee?: string
    categoryId?: string
    categoryName?: string
    filter?: string
};

export type CreateTodoOutcome = 'empty' | 'success';

export type SubmitCreateTodoBag = {
    id: string
    timestamp: string
    bagVersion: string
    credential?: string
    description?: string
    dueDate?: string
    assignee?: string
    categoryId?: string
    categoryName?: string
    filter?: string
    created?: boolean
    error?: CatchError
};

export type SubmitCreateTodoOutcome = 'success';

export type ToggleTodoBag = {
    id: string
    timestamp: string
    bagVersion: string
    credential?: string
    todoId: string
    categoryId?: string
    categoryName?: string
    filter?: string
    toggled?: boolean
    error?: CatchError
};

export type ToggleTodoOutcome = 'success';

export type ToggleAllBag = {
    id: string
    timestamp: string
    bagVersion: string
    credential?: string
    categoryId?: string
    categoryName?: string
    filter?: string
    toggled?: boolean
    error?: CatchError
};

export type ToggleAllOutcome = 'success';

export type EditTodoBag = {
    id: string
    timestamp: string
    bagVersion: string
    credential?: string
    todoId: string
    todo?: TodoItem
    description?: string
    dueDate?: string
};

export type EditTodoOutcome = 'success';

export type EditedTodoChangedBag = {
    id: string
    timestamp: string
    bagVersion: string
    credential?: string
    description: string
};

export type EditedTodoChangedOutcome = 'success';

export type EditedTodoDueDateChangedBag = {
    id: string
    timestamp: string
    bagVersion: string
    credential?: string
    dueDate: string
};

export type EditedTodoDueDateChangedOutcome = 'success';

export type EditedTodoKeyPressedBag = {
    id: string
    timestamp: string
    bagVersion: string
    credential?: string
    keyCode: number
};

export type EditedTodoKeyPressedOutcome = 'esc' | 'other';

export type UpdateTodoBag = {
    id: string
    timestamp: string
    bagVersion: string
    credential?: string
    todoId?: string
    description?: string
    dueDate?: string
    categoryId?: string
    categoryName?: string
    filter?: string
};

export type UpdateTodoOutcome = 'empty' | 'success';

export type SubmitUpdateTodoBag = {
    id: string
    timestamp: string
    bagVersion: string
    credential?: string
    todoId?: string
    description?: string
    dueDate?: string
    categoryId?: string
    categoryName?: string
    filter?: string
    updated?: boolean
    error?: CatchError
};

export type SubmitUpdateTodoOutcome = 'success';

export type DeleteTodoBag = {
    id: string
    timestamp: string
    bagVersion: string
    credential?: string
    todoId: string
    categoryId?: string
    categoryName?: string
    filter?: string
    deleted?: boolean
    error?: CatchError
};

export type DeleteTodoOutcome = 'success';

export type ClearDoneBag = {
    id: string
    timestamp: string
    bagVersion: string
    credential?: string
    categoryId?: string
    categoryName?: string
    filter?: string
    cleared?: boolean
    error?: CatchError
};

export type ClearDoneOutcome = 'success';

export type TodoViewBag = {
    id: string
    timestamp: string
    bagVersion: string
    credential?: string
    categoryId?: string
    categoryName?: string
    filter?: string
    draft?: string
    draftDueDate?: string
    draftAssignee?: string
    editingId?: string
    editedDescription?: string
    editedDueDate?: string
    todos?: TodoItem[]
    userNames?: string[]
    loading?: boolean
    loggedIn?: boolean
    customerId?: string
    role?: string
    visibleTodos?: TodoItem[]
    itemsLeftLabel?: string
    allDone?: boolean
    canCreateOwn?: boolean
    canAssignOthers?: boolean
};
