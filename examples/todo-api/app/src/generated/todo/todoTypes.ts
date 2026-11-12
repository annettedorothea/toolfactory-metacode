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
};

export type CategoryByNameResult = {
    found: boolean
    category?: Category
};

export type BagAuto = {
    id: string
    timestamp: string
};

export const BAG_VERSION = 'v1';

export type CreateCategoryBagV1 = {
    id: string
    timestamp: string
    bagVersion: string
    name: string
    category?: Category
};

export type CreateCategoryBag = CreateCategoryBagV1;

export type CreateCategoryOutcome = 'success';

export type UpdateCategoryBagV1 = {
    id: string
    timestamp: string
    bagVersion: string
    categoryId: string
    name: string
    category?: Category
};

export type UpdateCategoryBag = UpdateCategoryBagV1;

export type UpdateCategoryOutcome = 'success';

export type DeleteCategoryBagV1 = {
    id: string
    timestamp: string
    bagVersion: string
    categoryId: string
};

export type DeleteCategoryBag = DeleteCategoryBagV1;

export type DeleteCategoryOutcome = 'success';

export type NotifyTodoCreatedBagV1 = {
    id: string
    timestamp: string
    bagVersion: string
    description: string
};

export type NotifyTodoCreatedBag = NotifyTodoCreatedBagV1;

export type NotifyTodoCreatedOutcome = 'success';

export type CreateTodoBagV1 = {
    id: string
    timestamp: string
    bagVersion: string
    description: string
    categoryId: string
    dueDate?: string
    assignee?: string
    done?: boolean
    createdDateTime?: string
    todo?: Todo
};

export type CreateTodoBag = CreateTodoBagV1;

export type CreateTodoOutcome = 'success';

export type ToggleTodoBagV1 = {
    id: string
    timestamp: string
    bagVersion: string
    todoId: string
    done?: boolean
    updatedDateTime?: string
    todo?: Todo
};

export type ToggleTodoBag = ToggleTodoBagV1;

export type ToggleTodoOutcome = 'success';

export type ToggleAllBagV1 = {
    id: string
    timestamp: string
    bagVersion: string
    categoryId: string
    done?: boolean
    ids?: string[]
    updatedDateTime?: string
};

export type ToggleAllBag = ToggleAllBagV1;

export type ToggleAllOutcome = 'success';

export type UpdateTodoBagV1 = {
    id: string
    timestamp: string
    bagVersion: string
    todoId: string
    description: string
    dueDate?: string
    updatedDateTime?: string
};

export type UpdateTodoBag = UpdateTodoBagV1;

export type UpdateTodoOutcome = 'success';

export type DeleteTodoBagV1 = {
    id: string
    timestamp: string
    bagVersion: string
    todoId: string
};

export type DeleteTodoBag = DeleteTodoBagV1;

export type DeleteTodoOutcome = 'success';

export type ClearDoneBagV1 = {
    id: string
    timestamp: string
    bagVersion: string
    categoryId: string
};

export type ClearDoneBag = ClearDoneBagV1;

export type ClearDoneOutcome = 'success';

export type GetAllTodosBag = {
    id: string
    timestamp: string
    bagVersion: string
    categoryId: string
    todoList?: TodoItem[]
};

export type GetAllCategoriesBag = {
    id: string
    timestamp: string
    bagVersion: string
    categories?: Category[]
};

export type GetUserNamesBag = {
    id: string
    timestamp: string
    bagVersion: string
    names?: string[]
};
