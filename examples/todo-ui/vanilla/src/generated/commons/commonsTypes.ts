import type { Category as CategoriesCategory } from '../categories/categoriesTypes.js';

export type BagAuto = {
    id: string
    timestamp: string
    credential?: string
};

export const BAG_VERSION = 'v1';

export type InitBag = {
    id: string
    timestamp: string
    bagVersion: string
    credential?: string
    categoryName: string
    filter: string
};

export type InitOutcome = 'success';

export type LoadAppBag = {
    id: string
    timestamp: string
    bagVersion: string
    credential?: string
    categoryName: string
    filter: string
};

export type LoadAppOutcome = 'success';

export type ChangeFilterBag = {
    id: string
    timestamp: string
    bagVersion: string
    credential?: string
    filter: string
    categoryId?: string
    categoryName?: string
};

export type ChangeFilterOutcome = 'success';

export type SelectCategoryBag = {
    id: string
    timestamp: string
    bagVersion: string
    credential?: string
    categoryId: string
    category?: CategoriesCategory
    categoryName?: string
    filter?: string
};

export type SelectCategoryOutcome = 'success';

export type RouteViewBag = {
    id: string
    timestamp: string
    bagVersion: string
    credential?: string
    categoryId?: string
    categoryName?: string
    filter?: string
    loading?: boolean
};
