# List categories (todomcp-queries)

1. `listTools` shows `getAllTodos`, `getAllCategories` and `getUserNames`, each with `readOnlyHint: true`.
2. `getAllCategories` with no arguments returns `categories` containing the default category.
3. `getAllTodos` with `categoryId` of that category returns `todoList` (empty on a fresh database).
