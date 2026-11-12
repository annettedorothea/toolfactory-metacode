export type Category = {
    categoryId: string
    name: string
};

export type CategoriesResult = {
    categories: Category[]
};

export type UpdateCategoryResult = {
    ok: boolean
    conflict: boolean
    category?: Category
};

export type BagAuto = {
    id: string
    timestamp: string
};

export const BAG_VERSION = 'v1';

export type LoadForRouteBagV1 = {
    id: string
    timestamp: string
    bagVersion: string
    categoryName: string
    filter: string
    categoriesResult?: CategoriesResult
    categories?: Category[]
    categoryId?: string
};

export type LoadForRouteBag = LoadForRouteBagV1;

export type LoadForRouteOutcome = 'ok';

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
};

export type CreateCategoryBag = CreateCategoryBagV1;

export type CreateCategoryOutcome = 'empty' | 'success';

export type SubmitCreateCategoryBagV1 = {
    id: string
    timestamp: string
    bagVersion: string
    name: string
    filter: string
    created?: Category
    categoryId?: string
    categoryName?: string
    categoriesResult?: CategoriesResult
    categories?: Category[]
};

export type SubmitCreateCategoryBag = SubmitCreateCategoryBagV1;

export type SubmitCreateCategoryOutcome = 'success';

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
};

export type RenameCategoryBag = RenameCategoryBagV1;

export type RenameCategoryOutcome = 'empty' | 'success';

export type SubmitRenameCategoryBagV1 = {
    id: string
    timestamp: string
    bagVersion: string
    targetCategoryId: string
    name: string
    activeCategoryId: string
    filter: string
    categoryId?: string
    updateResult?: UpdateCategoryResult
    categoriesResult?: CategoriesResult
    categories?: Category[]
    categoryName?: string
};

export type SubmitRenameCategoryBag = SubmitRenameCategoryBagV1;

export type SubmitRenameCategoryOutcome = 'conflict' | 'success';

export type RemoveCategoryBagV1 = {
    id: string
    timestamp: string
    bagVersion: string
    targetCategoryId: string
    activeCategoryId: string
    filter: string
    deleted?: boolean
    categoriesResult?: CategoriesResult
    categories?: Category[]
    categoryId?: string
    categoryName?: string
};

export type RemoveCategoryBag = RemoveCategoryBagV1;

export type RemoveCategoryOutcome = 'success';
