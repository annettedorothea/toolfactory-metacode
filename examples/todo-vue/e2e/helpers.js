export async function openFreshCategory(page) {
    const categoryId = `e2e_${Date.now()}_${Math.floor(Math.random() * 1e6)}`;
    await page.goto(`/#/${categoryId}/all`);
    await page.locator('#newTodoInput').waitFor();
    await page.getByText('0 items left').waitFor();
    return categoryId;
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
