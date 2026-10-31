export type TodoItem = {
    id: string
    description: string
    done: boolean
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

export type InitBagV1 = {
    id: string
    timestamp: string
    bagVersion: string
    categoryId: string
    filter: string
};

export type InitBag = InitBagV1;

export type InitOutcome = 'success';

export type LoadTodosBagV1 = {
    id: string
    timestamp: string
    bagVersion: string
    categoryId: string
    filter: string
    found?: boolean
    todoList?: TodoItem[]
};

export type LoadTodosBag = LoadTodosBagV1;

export type LoadTodosOutcome = 'ok' | 'missing';

export type EnsureCategoryBagV1 = {
    id: string
    timestamp: string
    bagVersion: string
    categoryId: string
    filter: string
};

export type EnsureCategoryBag = EnsureCategoryBagV1;

export type EnsureCategoryOutcome = 'success';

export type LoadTodosReadyBagV1 = {
    id: string
    timestamp: string
    bagVersion: string
    categoryId: string
    filter: string
    todoList?: TodoItem[]
};

export type LoadTodosReadyBag = LoadTodosReadyBagV1;

export type LoadTodosReadyOutcome = 'ok';

export type ChangeFilterBagV1 = {
    id: string
    timestamp: string
    bagVersion: string
    categoryId: string
    filter: string
};

export type ChangeFilterBag = ChangeFilterBagV1;

export type ChangeFilterOutcome = 'success';

export type NewTodoChangedBagV1 = {
    id: string
    timestamp: string
    bagVersion: string
    value: string
};

export type NewTodoChangedBag = NewTodoChangedBagV1;

export type NewTodoChangedOutcome = 'success';

export type NewTodoKeyPressedBagV1 = {
    id: string
    timestamp: string
    bagVersion: string
    keyCode: number
    description: string
    categoryId: string
    filter: string
};

export type NewTodoKeyPressedBag = NewTodoKeyPressedBagV1;

export type NewTodoKeyPressedOutcome = 'enter' | 'esc' | 'other';

export type CreateTodoBagV1 = {
    id: string
    timestamp: string
    bagVersion: string
    description: string
    categoryId: string
    filter: string
};

export type CreateTodoBag = CreateTodoBagV1;

export type CreateTodoOutcome = 'empty' | 'success';

export type ToggleTodoBagV1 = {
    id: string
    timestamp: string
    bagVersion: string
    todoId: string
    categoryId: string
    filter: string
};

export type ToggleTodoBag = ToggleTodoBagV1;

export type ToggleTodoOutcome = 'success';

export type ToggleAllBagV1 = {
    id: string
    timestamp: string
    bagVersion: string
    categoryId: string
    filter: string
};

export type ToggleAllBag = ToggleAllBagV1;

export type ToggleAllOutcome = 'success';

export type EditTodoBagV1 = {
    id: string
    timestamp: string
    bagVersion: string
    todoId: string
    description: string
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

export type EditedTodoKeyPressedBagV1 = {
    id: string
    timestamp: string
    bagVersion: string
    keyCode: number
    todoId: string
    description: string
    categoryId: string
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
    categoryId: string
    filter: string
};

export type UpdateTodoBag = UpdateTodoBagV1;

export type UpdateTodoOutcome = 'empty' | 'success';

export type DeleteTodoBagV1 = {
    id: string
    timestamp: string
    bagVersion: string
    todoId: string
    categoryId: string
    filter: string
};

export type DeleteTodoBag = DeleteTodoBagV1;

export type DeleteTodoOutcome = 'success';

export type ClearDoneBagV1 = {
    id: string
    timestamp: string
    bagVersion: string
    categoryId: string
    filter: string
};

export type ClearDoneBag = ClearDoneBagV1;

export type ClearDoneOutcome = 'success';
