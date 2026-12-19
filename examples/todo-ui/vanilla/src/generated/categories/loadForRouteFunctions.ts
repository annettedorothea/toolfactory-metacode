import type { LoadForRouteBag } from './categoriesTypes.js';

export interface LoadForRouteFunctions {
    computeCategoryId(bag: LoadForRouteBag): Promise<void>
}
