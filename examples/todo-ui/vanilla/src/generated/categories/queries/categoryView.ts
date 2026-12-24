import { journalWriter, type Journal } from '../../journal/journal.js';
import type { Runtime, DevExecuteFlag } from '../../utils/runtime.js';
import { categoryViewFunctions } from '../../../categories/categoryViewFunctions.js';
import type { CategoriesGateways } from '../categoriesGateways.js';
import type { CategoriesLookups } from '../categoriesLookups.js';
import type { CategoryViewBag, Category } from '../categoriesTypes.js';
import { BAG_VERSION } from '../categoriesTypes.js';

const MODULE = 'categories';
const QUERY = 'categoryView';

export type CategoryViewDeps = Runtime & DevExecuteFlag & {
    lookups: CategoriesLookups
    gateways: CategoriesGateways
    journal: Journal
};

export type CategoryViewCallOptions = {
    id?: string
    timestamp?: string
    credential?: string
};

export async function categoryView(
    deps: CategoryViewDeps,
    options?: CategoryViewCallOptions
): Promise<{ categoryId: string; categories: Category[]; categoryDraft: string; editingCategoryId: string; editedCategoryName: string; canManageCategories: boolean }> {
    const bag: CategoryViewBag = {
        id: options?.id ?? deps.uuid(),
        timestamp: options?.timestamp ?? deps.now(),
        bagVersion: BAG_VERSION,
        credential: options?.credential,
    };
    return executeCategoryView(bag, deps);
}

export async function executeCategoryView(
    bag: CategoryViewBag,
    deps: CategoryViewDeps
): Promise<{ categoryId: string; categories: Category[]; categoryDraft: string; editingCategoryId: string; editedCategoryName: string; canManageCategories: boolean }> {
    const journal = journalWriter(deps, { module: MODULE, query: QUERY }, bag);
    try {
        await journal('start');

        bag.categoryId = await deps.lookups.categoryId();
        bag.categories = await deps.lookups.categories();
        bag.categoryDraft = await deps.lookups.categoryDraft();
        bag.editingCategoryId = await deps.lookups.editingCategoryId();
        bag.editedCategoryName = await deps.lookups.editedCategoryName();
        bag.role = await deps.lookups.role();
        await categoryViewFunctions.computeCanManageCategories(bag);

        await journal('done');
        return { categoryId: bag.categoryId!, categories: bag.categories!, categoryDraft: bag.categoryDraft!, editingCategoryId: bag.editingCategoryId!, editedCategoryName: bag.editedCategoryName!, canManageCategories: bag.canManageCategories! };
    } catch (error) {
        try {
            await journal('failed', { error });
        } catch {
        }
        throw error;
    }
}
