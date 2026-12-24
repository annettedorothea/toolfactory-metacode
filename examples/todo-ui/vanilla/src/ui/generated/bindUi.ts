import type { CategoriesApi } from '../../generated/categories/categoriesApi.js';
import type { CommonsApi } from '../../generated/commons/commonsApi.js';
import type { TodosApi } from '../../generated/todos/todosApi.js';

let pendingClick: ReturnType<typeof setTimeout> | undefined;

function scheduleClick(run: () => void): void {
    if (pendingClick !== undefined) {
        clearTimeout(pendingClick);
    }
    pendingClick = setTimeout(() => {
        pendingClick = undefined;
        run();
    }, 250);
}

function keyCodeOf(event: KeyboardEvent): number {
    if (event.key === 'Enter') return 13;
    if (event.key === 'Escape') return 27;
    return event.keyCode;
}

function itemField(el: HTMLElement, list: string, field: string): string {
    const row = el.closest(`[data-list-item="${list}"]`);
    return row?.getAttribute(`data-item-${field.replace(/[A-Z]/g, (ch) => `-${ch.toLowerCase()}`)}`) ?? '';
}


export type UiModules = {
    categories: CategoriesApi;
    commons: CommonsApi;
    todos: TodosApi;
};

export function bindUi(root: HTMLElement, modules: UiModules): void {
    root.addEventListener("input", (event) => {
        dispatch(event, modules);
    });
    root.addEventListener("keydown", (event) => {
        dispatch(event, modules);
    });
    root.addEventListener("click", (event) => {
        dispatch(event, modules);
    });
    root.addEventListener("dblclick", (event) => {
        dispatch(event, modules);
    });
    root.addEventListener("submit", (event) => {
        dispatch(event, modules);
    });
    root.addEventListener("change", (event) => {
        dispatch(event, modules);
    });
}

function dispatch(event: Event, modules: UiModules): void {
    const target = event.target;
    if (!(target instanceof Element)) {
        return;
    }
    const el = target.closest('[data-ui]') as HTMLElement | null;
    if (!el) {
        return;
    }
    const id = el.getAttribute('data-ui');
    if (!id) {
        return;
    }
    if (id === "editedCategory" && event.type === "input") {
        void modules.categories.editedCategoryChanged({ name: (event.target as HTMLInputElement).value }).catch((error) => {
            console.error("categories.editedCategoryChanged failed", error);
        });
        return;
    }
    if (id === "editedCategory" && event.type === "keydown") {
        void modules.categories.editedCategoryKeyPressed({ keyCode: keyCodeOf(event as KeyboardEvent) }).catch((error) => {
            console.error("categories.editedCategoryKeyPressed failed", error);
        });
        return;
    }
    if (id === "categoryItem" && event.type === "click") {
        scheduleClick(() => {
            void modules.commons.selectCategory({ categoryId: itemField(el, "category", "categoryId") }).catch((error) => {
            console.error("commons.selectCategory failed", error);
        });
        });
        return;
    }
    if (id === "categoryItem" && event.type === "dblclick") {
        void modules.categories.editCategory({ categoryId: itemField(el, "category", "categoryId") }).catch((error) => {
            console.error("categories.editCategory failed", error);
        });
        return;
    }
    if (id === "deleteCategory" && event.type === "click") {
        void modules.categories.removeCategory({ targetCategoryId: itemField(el, "category", "categoryId") }).catch((error) => {
            console.error("categories.removeCategory failed", error);
        });
        return;
    }
    if (id === "categoryBrowse" && event.type === "click") {
        void modules.commons.selectCategory({ categoryId: itemField(el, "category", "categoryId") }).catch((error) => {
            console.error("commons.selectCategory failed", error);
        });
        return;
    }
    if (id === "newCategory.name" && event.type === "input") {
        void modules.categories.newCategoryChanged({ value: (event.target as HTMLInputElement).value }).catch((error) => {
            console.error("categories.newCategoryChanged failed", error);
        });
        return;
    }
    if (id === "newCategory.name" && event.type === "keydown") {
        void modules.categories.newCategoryKeyPressed({ keyCode: keyCodeOf(event as KeyboardEvent) }).catch((error) => {
            console.error("categories.newCategoryKeyPressed failed", error);
        });
        return;
    }
    if (id === "newCategory" && event.type === "submit") {
        event.preventDefault();
        void modules.categories.createCategory({}).catch((error) => {
            console.error("categories.createCategory failed", error);
        });
        return;
    }
    if (id === "login" && event.type === "click") {
        void modules.commons.startLogin({}).catch((error) => {
            console.error("commons.startLogin failed", error);
        });
        return;
    }
    if (id === "logout" && event.type === "click") {
        void modules.commons.logout({}).catch((error) => {
            console.error("commons.logout failed", error);
        });
        return;
    }
    if (id === "filters.all" && event.type === "click") {
        void modules.commons.changeFilter({ filter: "all" }).catch((error) => {
            console.error("commons.changeFilter failed", error);
        });
        return;
    }
    if (id === "filters.open" && event.type === "click") {
        void modules.commons.changeFilter({ filter: "open" }).catch((error) => {
            console.error("commons.changeFilter failed", error);
        });
        return;
    }
    if (id === "filters.done" && event.type === "click") {
        void modules.commons.changeFilter({ filter: "done" }).catch((error) => {
            console.error("commons.changeFilter failed", error);
        });
        return;
    }
    if (id === "newTodo.description" && event.type === "input") {
        void modules.todos.newTodoChanged({ value: (event.target as HTMLInputElement).value }).catch((error) => {
            console.error("todos.newTodoChanged failed", error);
        });
        return;
    }
    if (id === "newTodo.description" && event.type === "keydown") {
        void modules.todos.newTodoKeyPressed({ keyCode: keyCodeOf(event as KeyboardEvent) }).catch((error) => {
            console.error("todos.newTodoKeyPressed failed", error);
        });
        return;
    }
    if (id === "newTodo.dueDate" && event.type === "input") {
        void modules.todos.newTodoDueDateChanged({ value: (event.target as HTMLInputElement).value }).catch((error) => {
            console.error("todos.newTodoDueDateChanged failed", error);
        });
        return;
    }
    if (id === "newTodo.dueDate" && event.type === "keydown") {
        void modules.todos.newTodoKeyPressed({ keyCode: keyCodeOf(event as KeyboardEvent) }).catch((error) => {
            console.error("todos.newTodoKeyPressed failed", error);
        });
        return;
    }
    if (id === "newTodo" && event.type === "submit") {
        event.preventDefault();
        void modules.todos.createTodo({}).catch((error) => {
            console.error("todos.createTodo failed", error);
        });
        return;
    }
    if (id === "newTodoAdmin.description" && event.type === "input") {
        void modules.todos.newTodoChanged({ value: (event.target as HTMLInputElement).value }).catch((error) => {
            console.error("todos.newTodoChanged failed", error);
        });
        return;
    }
    if (id === "newTodoAdmin.description" && event.type === "keydown") {
        void modules.todos.newTodoKeyPressed({ keyCode: keyCodeOf(event as KeyboardEvent) }).catch((error) => {
            console.error("todos.newTodoKeyPressed failed", error);
        });
        return;
    }
    if (id === "newTodoAdmin.dueDate" && event.type === "input") {
        void modules.todos.newTodoDueDateChanged({ value: (event.target as HTMLInputElement).value }).catch((error) => {
            console.error("todos.newTodoDueDateChanged failed", error);
        });
        return;
    }
    if (id === "newTodoAdmin.dueDate" && event.type === "keydown") {
        void modules.todos.newTodoKeyPressed({ keyCode: keyCodeOf(event as KeyboardEvent) }).catch((error) => {
            console.error("todos.newTodoKeyPressed failed", error);
        });
        return;
    }
    if (id === "newTodoAdmin.assignee" && event.type === "input") {
        void modules.todos.newTodoAssigneeChanged({ value: (event.target as HTMLInputElement).value }).catch((error) => {
            console.error("todos.newTodoAssigneeChanged failed", error);
        });
        return;
    }
    if (id === "newTodoAdmin.assignee" && event.type === "keydown") {
        void modules.todos.newTodoKeyPressed({ keyCode: keyCodeOf(event as KeyboardEvent) }).catch((error) => {
            console.error("todos.newTodoKeyPressed failed", error);
        });
        return;
    }
    if (id === "newTodoAdmin" && event.type === "submit") {
        event.preventDefault();
        void modules.todos.createTodo({}).catch((error) => {
            console.error("todos.createTodo failed", error);
        });
        return;
    }
    if (id === "toggleAll" && event.type === "change") {
        void modules.todos.toggleAll({}).catch((error) => {
            console.error("todos.toggleAll failed", error);
        });
        return;
    }
    if (id === "toggleTodo" && event.type === "change") {
        void modules.todos.toggleTodo({ todoId: itemField(el, "todo", "id") }).catch((error) => {
            console.error("todos.toggleTodo failed", error);
        });
        return;
    }
    if (id === "editTodo.description" && event.type === "input") {
        void modules.todos.editedTodoChanged({ description: (event.target as HTMLInputElement).value }).catch((error) => {
            console.error("todos.editedTodoChanged failed", error);
        });
        return;
    }
    if (id === "editTodo.description" && event.type === "keydown") {
        void modules.todos.editedTodoKeyPressed({ keyCode: keyCodeOf(event as KeyboardEvent) }).catch((error) => {
            console.error("todos.editedTodoKeyPressed failed", error);
        });
        return;
    }
    if (id === "editTodo.dueDate" && event.type === "input") {
        void modules.todos.editedTodoDueDateChanged({ dueDate: (event.target as HTMLInputElement).value }).catch((error) => {
            console.error("todos.editedTodoDueDateChanged failed", error);
        });
        return;
    }
    if (id === "editTodo.dueDate" && event.type === "keydown") {
        void modules.todos.editedTodoKeyPressed({ keyCode: keyCodeOf(event as KeyboardEvent) }).catch((error) => {
            console.error("todos.editedTodoKeyPressed failed", error);
        });
        return;
    }
    if (id === "editTodo" && event.type === "submit") {
        event.preventDefault();
        void modules.todos.updateTodo({}).catch((error) => {
            console.error("todos.updateTodo failed", error);
        });
        return;
    }
    if (id === "todoItem" && event.type === "dblclick") {
        void modules.todos.editTodo({ todoId: itemField(el, "todo", "id") }).catch((error) => {
            console.error("todos.editTodo failed", error);
        });
        return;
    }
    if (id === "deleteTodo" && event.type === "click") {
        void modules.todos.deleteTodo({ todoId: itemField(el, "todo", "id") }).catch((error) => {
            console.error("todos.deleteTodo failed", error);
        });
        return;
    }
    if (id === "clearDone" && event.type === "click") {
        void modules.todos.clearDone({}).catch((error) => {
            console.error("todos.clearDone failed", error);
        });
        return;
    }
}
