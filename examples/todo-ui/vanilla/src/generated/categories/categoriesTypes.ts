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
    credential?: string
};

export const BAG_VERSION = 'v1';

export type LoadForRouteBag = {
    id: string
    timestamp: string
    bagVersion: string
    credential?: string
    categoryName: string
    filter: string
    categoriesResult?: CategoriesResult
    categories?: Category[]
    categoryId?: string
};

export type LoadForRouteOutcome = 'ok';

export type NewCategoryChangedBag = {
    id: string
    timestamp: string
    bagVersion: string
    credential?: string
    value: string
};

export type NewCategoryChangedOutcome = 'success';

export type NewCategoryKeyPressedBag = {
    id: string
    timestamp: string
    bagVersion: string
    credential?: string
    keyCode: number
    name?: string
    filter?: string
};

export type NewCategoryKeyPressedOutcome = 'enter' | 'esc' | 'other';

export type CreateCategoryBag = {
    id: string
    timestamp: string
    bagVersion: string
    credential?: string
    name?: string
    filter?: string
};

export type CreateCategoryOutcome = 'empty' | 'success';

export type SubmitCreateCategoryBag = {
    id: string
    timestamp: string
    bagVersion: string
    credential?: string
    name?: string
    filter?: string
    created?: Category
    categoryId?: string
    categoryName?: string
    categoriesResult?: CategoriesResult
    categories?: Category[]
};

export type SubmitCreateCategoryOutcome = 'success';

export type EditCategoryBag = {
    id: string
    timestamp: string
    bagVersion: string
    credential?: string
    categoryId: string
    name: string
};

export type EditCategoryOutcome = 'success';

export type EditedCategoryChangedBag = {
    id: string
    timestamp: string
    bagVersion: string
    credential?: string
    name: string
};

export type EditedCategoryChangedOutcome = 'success';

export type EditedCategoryKeyPressedBag = {
    id: string
    timestamp: string
    bagVersion: string
    credential?: string
    keyCode: number
    targetCategoryId?: string
    name?: string
    activeCategoryId?: string
    filter?: string
};

export type EditedCategoryKeyPressedOutcome = 'enter' | 'esc' | 'other';

export type RenameCategoryBag = {
    id: string
    timestamp: string
    bagVersion: string
    credential?: string
    targetCategoryId?: string
    name?: string
    activeCategoryId?: string
    filter?: string
};

export type RenameCategoryOutcome = 'empty' | 'success';

export type SubmitRenameCategoryBag = {
    id: string
    timestamp: string
    bagVersion: string
    credential?: string
    targetCategoryId?: string
    name?: string
    activeCategoryId?: string
    filter?: string
    categoryId?: string
    updateResult?: UpdateCategoryResult
    categoriesResult?: CategoriesResult
    categories?: Category[]
    categoryName?: string
};

export type SubmitRenameCategoryOutcome = 'conflict' | 'success';

export type RemoveCategoryBag = {
    id: string
    timestamp: string
    bagVersion: string
    credential?: string
    targetCategoryId: string
    activeCategoryId?: string
    filter?: string
    deleted?: boolean
    categoriesResult?: CategoriesResult
    categories?: Category[]
    categoryName?: string
    categoryId?: string
};

export type RemoveCategoryOutcome = 'success';

export type CategoryViewBag = {
    id: string
    timestamp: string
    bagVersion: string
    credential?: string
    categoryId?: string
    categories?: Category[]
    categoryDraft?: string
    editingCategoryId?: string
    editedCategoryName?: string
};
