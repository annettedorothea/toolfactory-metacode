export async function openFreshCategory(page) {
    const categoryName = `e2e_${Date.now()}_${Math.floor(Math.random() * 1e6)}`;
    await page.goto('/defaultCategory/all');
    await page.locator('#newTodoInput').waitFor();
    await page.getByText('0 items left').waitFor();

    const input = page.locator('#newCategoryInput');
    await input.click();
    await input.pressSequentially(categoryName);
    await input.press('Enter');
    await page.locator('.category-link', { hasText: categoryName }).waitFor();
    await expectUrlCategory(page, categoryName);
    await page.getByText('0 items left').waitFor();
    return categoryName;
}

async function expectUrlCategory(page, categoryName) {
    await page.waitForURL(new RegExp(`/${categoryName}/`));
}

export async function addTodo(page, text) {
    const input = page.locator('#newTodoInput');
    await input.click();
    await input.pressSequentially(text);
    await input.press('Enter');
    await page.locator('.todo-list li label', { hasText: text }).waitFor();
}

export function todoItems(page) {
    return page.locator('.todo-list li');
}

export function todoLabels(page) {
    return page.locator('.todo-list li label');
}
