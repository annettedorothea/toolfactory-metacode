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
};

export type LoadAppBag = LoadAppBagV1;

export type LoadAppOutcome = 'success';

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
};

export type SelectCategoryBag = SelectCategoryBagV1;

export type SelectCategoryOutcome = 'success';
