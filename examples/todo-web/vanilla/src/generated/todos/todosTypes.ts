export type TodoItem = {
    id: string
    description: string
    done: boolean
    createdDateTime: string
    dueDate?: string
    assignee?: string
};

export type UserNamesResult = {
    names: string[]
};

export type TodoListResult = {
    found: boolean
    todoList: TodoItem[]
};

export type BagAuto = {
    id: string
    timestamp: string
};

export const BAG_VERSION = 'v1';

export type ReloadTodosBagV1 = {
    id: string
    timestamp: string
    bagVersion: string
    categoryId: string
    categoryName: string
    filter: string
    todosResult?: TodoListResult
    todoList?: TodoItem[]
};

export type ReloadTodosBag = ReloadTodosBagV1;

export type ReloadTodosOutcome = 'ok';

export type LoadUserNamesBagV1 = {
    id: string
    timestamp: string
    bagVersion: string
    userNamesResult?: UserNamesResult
    names?: string[]
};

export type LoadUserNamesBag = LoadUserNamesBagV1;

export type LoadUserNamesOutcome = 'ok';

export type NewTodoChangedBagV1 = {
    id: string
    timestamp: string
    bagVersion: string
    value: string
};

export type NewTodoChangedBag = NewTodoChangedBagV1;

export type NewTodoChangedOutcome = 'success';

export type NewTodoDueDateChangedBagV1 = {
    id: string
    timestamp: string
    bagVersion: string
    value: string
};

export type NewTodoDueDateChangedBag = NewTodoDueDateChangedBagV1;

export type NewTodoDueDateChangedOutcome = 'success';

export type NewTodoAssigneeChangedBagV1 = {
    id: string
    timestamp: string
    bagVersion: string
    value: string
};

export type NewTodoAssigneeChangedBag = NewTodoAssigneeChangedBagV1;

export type NewTodoAssigneeChangedOutcome = 'success';

export type NewTodoKeyPressedBagV1 = {
    id: string
    timestamp: string
    bagVersion: string
    keyCode: number
    description: string
    dueDate: string
    assignee: string
    categoryId: string
    categoryName: string
    filter: string
};

export type NewTodoKeyPressedBag = NewTodoKeyPressedBagV1;

export type NewTodoKeyPressedOutcome = 'enter' | 'esc' | 'other';

export type CreateTodoBagV1 = {
    id: string
    timestamp: string
    bagVersion: string
    description: string
    dueDate: string
    assignee: string
    categoryId: string
    categoryName: string
    filter: string
};

export type CreateTodoBag = CreateTodoBagV1;

export type CreateTodoOutcome = 'empty' | 'success';

export type SubmitCreateTodoBagV1 = {
    id: string
    timestamp: string
    bagVersion: string
    description: string
    dueDate: string
    assignee: string
    categoryId: string
    categoryName: string
    filter: string
    created?: boolean
};

export type SubmitCreateTodoBag = SubmitCreateTodoBagV1;

export type SubmitCreateTodoOutcome = 'success';

export type ToggleTodoBagV1 = {
    id: string
    timestamp: string
    bagVersion: string
    todoId: string
    categoryId: string
    categoryName: string
    filter: string
    toggled?: boolean
};

export type ToggleTodoBag = ToggleTodoBagV1;

export type ToggleTodoOutcome = 'success';

export type ToggleAllBagV1 = {
    id: string
    timestamp: string
    bagVersion: string
    categoryId: string
    categoryName: string
    filter: string
    toggled?: boolean
};

export type ToggleAllBag = ToggleAllBagV1;

export type ToggleAllOutcome = 'success';

export type EditTodoBagV1 = {
    id: string
    timestamp: string
    bagVersion: string
    todoId: string
    description: string
    dueDate: string
};

export type EditTodoBag = EditTodoBagV1;

export type EditTodoOutcome = 'success';

export type EditedTodoChangedBagV1 = {
    id: string
    timestamp: string
    bagVersion: string
    description: string
};

export type EditedTodoChangedBag = EditedTodoChangedBagV1;

export type EditedTodoChangedOutcome = 'success';

export type EditedTodoDueDateChangedBagV1 = {
    id: string
    timestamp: string
    bagVersion: string
    dueDate: string
};

export type EditedTodoDueDateChangedBag = EditedTodoDueDateChangedBagV1;

export type EditedTodoDueDateChangedOutcome = 'success';

export type EditedTodoKeyPressedBagV1 = {
    id: string
    timestamp: string
    bagVersion: string
    keyCode: number
    todoId: string
    description: string
    dueDate: string
    categoryId: string
    categoryName: string
    filter: string
};

export type EditedTodoKeyPressedBag = EditedTodoKeyPressedBagV1;

export type EditedTodoKeyPressedOutcome = 'enter' | 'esc' | 'other';

export type UpdateTodoBagV1 = {
    id: string
    timestamp: string
    bagVersion: string
    todoId: string
    description: string
    dueDate: string
    categoryId: string
    categoryName: string
    filter: string
};

export type UpdateTodoBag = UpdateTodoBagV1;

export type UpdateTodoOutcome = 'empty' | 'success';

export type SubmitUpdateTodoBagV1 = {
    id: string
    timestamp: string
    bagVersion: string
    todoId: string
    description: string
    dueDate: string
    categoryId: string
    categoryName: string
    filter: string
    updated?: boolean
};

export type SubmitUpdateTodoBag = SubmitUpdateTodoBagV1;

export type SubmitUpdateTodoOutcome = 'success';

export type DeleteTodoBagV1 = {
    id: string
    timestamp: string
    bagVersion: string
    todoId: string
    categoryId: string
    categoryName: string
    filter: string
    deleted?: boolean
};

export type DeleteTodoBag = DeleteTodoBagV1;

export type DeleteTodoOutcome = 'success';

export type ClearDoneBagV1 = {
    id: string
    timestamp: string
    bagVersion: string
    categoryId: string
    categoryName: string
    filter: string
    cleared?: boolean
};

export type ClearDoneBag = ClearDoneBagV1;

export type ClearDoneOutcome = 'success';
