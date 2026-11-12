import { test, expect } from '@playwright/test';
import { openFreshCategory, addTodo, todoItems, todoLabels } from './helpers.js';

test.describe('TodoMVC DOM contract', () => {
    test('starts empty for a new category path', async ({ page }) => {
        const categoryName = await openFreshCategory(page);
        await expect(page).toHaveURL(new RegExp(`/${categoryName}/all$`));
        await expect(todoItems(page)).toHaveCount(0);
        await expect(page.locator('.todo-count')).toHaveText('0 items left');
        await expect(page.locator('#newTodoInput')).toHaveValue('');
    });

    test('creates todos with Enter and ignores empty Enter', async ({ page }) => {
        await openFreshCategory(page);
        await addTodo(page, 'buy milk');
        await addTodo(page, 'walk dog');
        await expect(todoItems(page)).toHaveCount(2);
        await expect(todoLabels(page)).toContainText(['buy milk', 'walk dog']);
        await expect(page.locator('.todo-count')).toHaveText('2 items left');
        await expect(page.locator('#newTodoInput')).toHaveValue('');

        await page.locator('#newTodoInput').press('Enter');
        await expect(todoItems(page)).toHaveCount(2);
    });

    test('Escape clears the new-todo draft without creating', async ({ page }) => {
        await openFreshCategory(page);
        await page.locator('#newTodoInput').pressSequentially('draft');
        await page.locator('#newTodoInput').press('Escape');
        await expect(page.locator('#newTodoInput')).toHaveValue('');
        await expect(todoItems(page)).toHaveCount(0);
    });

    test('toggles a todo and updates the remaining count', async ({ page }) => {
        await openFreshCategory(page);
        await addTodo(page, 'alpha');
        await addTodo(page, 'beta');

        await todoItems(page).filter({ hasText: 'alpha' }).locator('.toggle').click();
        await expect(todoItems(page).filter({ hasText: 'alpha' })).toHaveClass(/completed/);
        await expect(page.locator('.todo-count')).toHaveText('1 item left');
        await expect(page.locator('.todo-list li.completed')).toHaveCount(1);
    });

    test('filters All / Active / Completed via path open and done', async ({ page }) => {
        const categoryName = await openFreshCategory(page);
        await addTodo(page, 'open one');
        await addTodo(page, 'done one');
        await todoItems(page).filter({ hasText: 'done one' }).locator('.toggle').click();
        await expect(todoItems(page).filter({ hasText: 'done one' })).toHaveClass(/completed/);

        await page.locator('.filters a', { hasText: 'Active' }).click();
        await expect(page).toHaveURL(new RegExp(`/${categoryName}/open$`));
        await expect(page.locator('.filters a.selected')).toHaveText('Active');
        await expect(todoLabels(page)).toContainText(['open one']);

        await page.locator('.filters a', { hasText: 'Completed' }).click();
        await expect(page).toHaveURL(new RegExp(`/${categoryName}/done$`));
        await expect(page.locator('.filters a.selected')).toHaveText('Completed');
        await expect(todoLabels(page)).toContainText(['done one']);

        await page.locator('.filters a', { hasText: 'All' }).click();
        await expect(page).toHaveURL(new RegExp(`/${categoryName}/all$`));
        await expect(todoLabels(page)).toContainText(['open one', 'done one']);
    });

    test('edits a todo on double-click Enter; Escape cancels edit', async ({ page }) => {
        await openFreshCategory(page);
        await addTodo(page, 'rename me');
        await addTodo(page, 'leave me');

        await page.locator('label', { hasText: 'leave me' }).dblclick();
        const cancelEdit = page.locator('.todo-list li.editing input.edit');
        await expect(cancelEdit).toBeVisible();
        await cancelEdit.click({ clickCount: 3 });
        await cancelEdit.pressSequentially('should not stick');
        await cancelEdit.press('Escape');
        await expect(page.locator('.todo-list li.editing')).toHaveCount(0);
        await expect(todoLabels(page)).toContainText(['rename me', 'leave me']);

        await page.locator('label', { hasText: 'rename me' }).dblclick();
        const edit = page.locator('.todo-list li.editing input.edit');
        await expect(edit).toBeVisible();
        await edit.click({ clickCount: 3 });
        await edit.pressSequentially('renamed');
        await edit.press('Enter');
        await expect(todoLabels(page)).toContainText(['renamed', 'leave me']);
    });

    test('deletes a todo with the destroy control', async ({ page }) => {
        await openFreshCategory(page);
        await addTodo(page, 'keep');
        await addTodo(page, 'drop');

        const drop = todoItems(page).filter({ hasText: 'drop' });
        await drop.hover();
        await drop.locator('button.destroy').click();
        await expect(todoLabels(page)).toContainText(['keep']);
        await expect(page.locator('.todo-count')).toHaveText('1 item left');
    });

    test('clears completed todos', async ({ page }) => {
        await openFreshCategory(page);
        await addTodo(page, 'alive');
        await addTodo(page, 'gone');
        await todoItems(page).filter({ hasText: 'gone' }).locator('.toggle').click();

        await page.locator('button.clear-completed').click();
        await expect(todoLabels(page)).toContainText(['alive']);
        await expect(page.locator('.todo-count')).toHaveText('1 item left');
    });

    test('toggle-all marks every visible todo completed', async ({ page }) => {
        await openFreshCategory(page);
        await addTodo(page, 'one');
        await addTodo(page, 'two');
        await addTodo(page, 'three');

        await page.locator('.toggle-all').click();
        await expect(page.locator('.todo-list li.completed')).toHaveCount(3);
        await expect(page.locator('.todo-count')).toHaveText('0 items left');
    });
});
