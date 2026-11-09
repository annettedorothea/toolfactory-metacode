export type TodoItem = {
    id: string
    description: string
    done: boolean
    dueDate?: string
};

export type Category = {
    categoryId: string
    name: string
};

export type TodoListResult = {
    found: boolean
    todoList: TodoItem[]
};

export type CategoriesResult = {
    categories: Category[]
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
    categoryName: string
    filter: string
};

export type InitBag = InitBagV1;

export type InitOutcome = 'success';

export type LoadAppBagV1 = {
    id: string
    timestamp: string
    bagVersion: string
    categoryName: string
    filter: string
    categories?: Category[]
    categoryId?: string
    todoList?: TodoItem[]
};

export type LoadAppBag = LoadAppBagV1;

export type LoadAppOutcome = 'ok';

export type ChangeFilterBagV1 = {
    id: string
    timestamp: string
    bagVersion: string
    categoryId: string
    categoryName: string
    filter: string
};

export type ChangeFilterBag = ChangeFilterBagV1;

export type ChangeFilterOutcome = 'success';

export type SelectCategoryBagV1 = {
    id: string
    timestamp: string
    bagVersion: string
    categoryId: string
    categoryName: string
    filter: string
    todoList?: TodoItem[]
};

export type SelectCategoryBag = SelectCategoryBagV1;

export type SelectCategoryOutcome = 'ok';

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

export type NewTodoKeyPressedBagV1 = {
    id: string
    timestamp: string
    bagVersion: string
    keyCode: number
    description: string
    dueDate: string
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
    categoryId: string
    categoryName: string
    filter: string
};

export type CreateTodoBag = CreateTodoBagV1;

export type CreateTodoOutcome = 'empty' | 'success';

export type ReloadTodosBagV1 = {
    id: string
    timestamp: string
    bagVersion: string
    categoryId: string
    categoryName: string
    filter: string
    todoList?: TodoItem[]
};

export type ReloadTodosBag = ReloadTodosBagV1;

export type ReloadTodosOutcome = 'ok';

export type ToggleTodoBagV1 = {
    id: string
    timestamp: string
    bagVersion: string
    todoId: string
    categoryId: string
    categoryName: string
    filter: string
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

export type DeleteTodoBagV1 = {
    id: string
    timestamp: string
    bagVersion: string
    todoId: string
    categoryId: string
    categoryName: string
    filter: string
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
};

export type ClearDoneBag = ClearDoneBagV1;

export type ClearDoneOutcome = 'success';

export type NewCategoryChangedBagV1 = {
    id: string
    timestamp: string
    bagVersion: string
    value: string
};

export type NewCategoryChangedBag = NewCategoryChangedBagV1;

export type NewCategoryChangedOutcome = 'success';

export type NewCategoryKeyPressedBagV1 = {
    id: string
    timestamp: string
    bagVersion: string
    keyCode: number
    name: string
    filter: string
};

export type NewCategoryKeyPressedBag = NewCategoryKeyPressedBagV1;

export type NewCategoryKeyPressedOutcome = 'enter' | 'esc' | 'other';

export type CreateCategoryBagV1 = {
    id: string
    timestamp: string
    bagVersion: string
    name: string
    filter: string
    categories?: Category[]
    categoryId?: string
    categoryName?: string
    todoList?: TodoItem[]
};

export type CreateCategoryBag = CreateCategoryBagV1;

export type CreateCategoryOutcome = 'empty' | 'success';

export type EditCategoryBagV1 = {
    id: string
    timestamp: string
    bagVersion: string
    categoryId: string
    name: string
};

export type EditCategoryBag = EditCategoryBagV1;

export type EditCategoryOutcome = 'success';

export type EditedCategoryChangedBagV1 = {
    id: string
    timestamp: string
    bagVersion: string
    name: string
};

export type EditedCategoryChangedBag = EditedCategoryChangedBagV1;

export type EditedCategoryChangedOutcome = 'success';

export type EditedCategoryKeyPressedBagV1 = {
    id: string
    timestamp: string
    bagVersion: string
    keyCode: number
    targetCategoryId: string
    name: string
    activeCategoryId: string
    filter: string
};

export type EditedCategoryKeyPressedBag = EditedCategoryKeyPressedBagV1;

export type EditedCategoryKeyPressedOutcome = 'enter' | 'esc' | 'other';

export type RenameCategoryBagV1 = {
    id: string
    timestamp: string
    bagVersion: string
    targetCategoryId: string
    name: string
    activeCategoryId: string
    filter: string
    categories?: Category[]
    categoryId?: string
    categoryName?: string
    todoList?: TodoItem[]
};

export type RenameCategoryBag = RenameCategoryBagV1;

export type RenameCategoryOutcome = 'empty' | 'conflict' | 'success';

export type RemoveCategoryBagV1 = {
    id: string
    timestamp: string
    bagVersion: string
    targetCategoryId: string
    activeCategoryId: string
    filter: string
    categories?: Category[]
    categoryId?: string
    categoryName?: string
    todoList?: TodoItem[]
};

export type RemoveCategoryBag = RemoveCategoryBagV1;

export type RemoveCategoryOutcome = 'success';
