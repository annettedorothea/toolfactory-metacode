export type Category = {
    categoryId: string
};

export type Todo = {
    id: string
    description: string
    done: boolean
    createdDateTime: string
    updatedDateTime?: string
    categoryId: string
};

export type TodoItem = {
    id: string
    description: string
    done: boolean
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
    categoryId: string
    category?: Category
};

export type CreateCategoryBag = CreateCategoryBagV1;

export type CreateCategoryOutcome = 'success';

export type CreateTodoBagV1 = {
    id: string
    timestamp: string
    bagVersion: string
    description: string
    categoryId: string
    requestedId?: string
    createdDateTime?: string
    todoId?: string
    done?: boolean
    todo?: Todo
};

export type CreateTodoBag = CreateTodoBagV1;

export type CreateTodoOutcome = 'success';

export type ToggleTodoBagV1 = {
    id: string
    timestamp: string
    bagVersion: string
    todoId: string
    updatedDateTime?: string
    done?: boolean
    todo?: Todo
};

export type ToggleTodoBag = ToggleTodoBagV1;

export type ToggleTodoOutcome = 'success';

export type ToggleAllBagV1 = {
    id: string
    timestamp: string
    bagVersion: string
    categoryId: string
    updatedDateTime?: string
    done?: boolean
    ids?: string[]
};

export type ToggleAllBag = ToggleAllBagV1;

export type ToggleAllOutcome = 'success';

export type UpdateTodoBagV1 = {
    id: string
    timestamp: string
    bagVersion: string
    todoId: string
    description: string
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
