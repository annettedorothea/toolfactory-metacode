import type { Journal } from '../journal/journal.js';
import type { Runtime, DevExecuteFlag } from '../utils/runtime.js';
import type { Spawn } from '../utils/spawn.js';
import type { Transaction } from '../utils/transaction.js';
import type { CategoriesModules } from './categoriesApi.js';
import type { CategoriesLookups } from './categoriesLookups.js';
import type { CategoriesGateways } from './categoriesGateways.js';
import type { CategoriesEffects } from './categoriesEffects.js';
import { executeLoadForRoute } from './commands/loadForRoute.js';
import type { LoadForRouteBag } from './categoriesTypes.js';
import { executeNewCategoryChanged } from './commands/newCategoryChanged.js';
import type { NewCategoryChangedBag } from './categoriesTypes.js';
import { executeNewCategoryKeyPressed } from './commands/newCategoryKeyPressed.js';
import type { NewCategoryKeyPressedBag } from './categoriesTypes.js';
import { executeCreateCategory } from './commands/createCategory.js';
import type { CreateCategoryBag } from './categoriesTypes.js';
import { executeSubmitCreateCategory } from './commands/submitCreateCategory.js';
import type { SubmitCreateCategoryBag } from './categoriesTypes.js';
import { executeEditCategory } from './commands/editCategory.js';
import type { EditCategoryBag } from './categoriesTypes.js';
import { executeEditedCategoryChanged } from './commands/editedCategoryChanged.js';
import type { EditedCategoryChangedBag } from './categoriesTypes.js';
import { executeEditedCategoryKeyPressed } from './commands/editedCategoryKeyPressed.js';
import type { EditedCategoryKeyPressedBag } from './categoriesTypes.js';
import { executeRenameCategory } from './commands/renameCategory.js';
import type { RenameCategoryBag } from './categoriesTypes.js';
import { executeSubmitRenameCategory } from './commands/submitRenameCategory.js';
import type { SubmitRenameCategoryBag } from './categoriesTypes.js';
import { executeRemoveCategory } from './commands/removeCategory.js';
import type { RemoveCategoryBag } from './categoriesTypes.js';
import { executeCategoryView } from './queries/categoryView.js';
import type { CategoryViewBag } from './categoriesTypes.js';

export type CategoriesDispatchDeps = Runtime & DevExecuteFlag & {
    lookups: CategoriesLookups
    effects: CategoriesEffects
    gateways: CategoriesGateways
    journal: Journal
    spawn: Spawn
    transaction: Transaction
    modules: CategoriesModules
};

export async function dispatch(
    op: string,
    bag: unknown,
    deps: CategoriesDispatchDeps
): Promise<unknown> {
    if (op === 'loadForRoute') {
        return executeLoadForRoute(bag as LoadForRouteBag, deps);
    }
    if (op === 'newCategoryChanged') {
        return executeNewCategoryChanged(bag as NewCategoryChangedBag, deps);
    }
    if (op === 'newCategoryKeyPressed') {
        return executeNewCategoryKeyPressed(bag as NewCategoryKeyPressedBag, deps);
    }
    if (op === 'createCategory') {
        return executeCreateCategory(bag as CreateCategoryBag, deps);
    }
    if (op === 'submitCreateCategory') {
        return executeSubmitCreateCategory(bag as SubmitCreateCategoryBag, deps);
    }
    if (op === 'editCategory') {
        return executeEditCategory(bag as EditCategoryBag, deps);
    }
    if (op === 'editedCategoryChanged') {
        return executeEditedCategoryChanged(bag as EditedCategoryChangedBag, deps);
    }
    if (op === 'editedCategoryKeyPressed') {
        return executeEditedCategoryKeyPressed(bag as EditedCategoryKeyPressedBag, deps);
    }
    if (op === 'renameCategory') {
        return executeRenameCategory(bag as RenameCategoryBag, deps);
    }
    if (op === 'submitRenameCategory') {
        return executeSubmitRenameCategory(bag as SubmitRenameCategoryBag, deps);
    }
    if (op === 'removeCategory') {
        return executeRemoveCategory(bag as RemoveCategoryBag, deps);
    }
    if (op === 'categoryView') {
        return executeCategoryView(bag as CategoryViewBag, deps);
    }
    throw new Error(`No dispatch handler for '${op}'`);
}
