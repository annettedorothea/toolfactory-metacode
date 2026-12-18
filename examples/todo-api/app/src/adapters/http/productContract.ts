import {
    namedSchemas,
    operationSchemas
} from '../../generated/todo/operationSchemas.js';

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE';

export type ProductOperation = {
    method: HttpMethod;
    path: string;
    operationId: string;
    summary: string;
    description: string;
    security?: 'bearer';
    parameters?: unknown[];
    requestBody?: unknown;
    responses: Record<string, unknown>;
};

export const OPENAPI_INFO = {
    title: 'Todo API',
    version: '0.9.7'
};

export const OPENAPI_SERVERS = [{ url: 'http://localhost:3000/api' }];

export const OPENAPI_COMPONENTS = {
    parameters: {
        Uuid: {
            name: 'uuid',
            in: 'query',
            required: false,
            schema: { type: 'string' },
            description:
                'Optional id of this call. For createCategory/createTodo this becomes the entity id. Omit it and the server assigns one.',
            example: 'call-1'
        }
    },
    securitySchemes: {
        bearerAuth: {
            type: 'http',
            scheme: 'bearer',
            description: 'Demo API key as Bearer token (expected value demo-api-key).'
        }
    },
    schemas: { ...namedSchemas }
};

const uuidRef = { $ref: '#/components/parameters/Uuid' };

function jsonBody(operationId: keyof typeof operationSchemas) {
    return {
        required: true,
        content: {
            'application/json': {
                schema: operationSchemas[operationId].input
            }
        }
    };
}

function jsonOk(operationId: keyof typeof operationSchemas, description: string) {
    const op = operationSchemas[operationId] as { output?: unknown };
    if (!op.output) {
        return { description };
    }
    return {
        description,
        content: {
            'application/json': {
                schema: op.output
            }
        }
    };
}

function queryParam(
    operationId: keyof typeof operationSchemas,
    name: string,
    description: string,
    example?: string
) {
    const input = operationSchemas[operationId].input as {
        properties?: Record<string, unknown>;
        required?: readonly string[];
    };
    const properties = input.properties ?? {};
    const requiredList = input.required ? [...input.required] : [];
    const param: Record<string, unknown> = {
        name,
        in: 'query',
        required: requiredList.includes(name),
        description,
        schema: properties[name] ?? { type: 'string' }
    };
    if (example !== undefined) {
        param.example = example;
    }
    return param;
}

export const PRODUCT_OPERATIONS: ProductOperation[] = [
    {
        method: 'GET',
        path: '/api/categories',
        operationId: 'getAllCategories',
        summary: 'List categories',
        description:
            'List all categories ordered by name.\nEach category has categoryId (UUID) and unique name.\n',
        parameters: [uuidRef],
        responses: {
            '200': jsonOk('getAllCategories', 'Category list')
        }
    },
    {
        method: 'POST',
        path: '/api/category/create',
        operationId: 'createCategory',
        summary: 'Create a category',
        description:
            'Create a category. name is required and must be unique.\nRequires demo API key (Authorization: Bearer demo-api-key).\nOptional query uuid becomes the categoryId. Omit it and the server assigns one.\nA fresh server already has the category named defaultCategory.\nReturns { category: { categoryId, name } }.\n',
        security: 'bearer',
        parameters: [uuidRef],
        requestBody: jsonBody('createCategory'),
        responses: {
            '200': jsonOk('createCategory', 'Category created'),
            '400': { description: 'Invalid input' },
            '401': { description: 'Missing or wrong API key' },
            '409': { description: 'Category name already exists' }
        }
    },
    {
        method: 'PUT',
        path: '/api/category/update',
        operationId: 'updateCategory',
        summary: 'Rename a category',
        description:
            'Rename a category. categoryId and name are required in the body.\nRequires demo API key (Authorization: Bearer demo-api-key).\nThe new name must be unique. categoryId stays stable.\nReturns { category: { categoryId, name } }.\n',
        security: 'bearer',
        parameters: [uuidRef],
        requestBody: jsonBody('updateCategory'),
        responses: {
            '200': jsonOk('updateCategory', 'Category renamed'),
            '400': { description: 'Unknown category or invalid input' },
            '401': { description: 'Missing or wrong API key' },
            '409': { description: 'Category name already exists' }
        }
    },
    {
        method: 'DELETE',
        path: '/api/category/delete',
        operationId: 'deleteCategory',
        summary: 'Delete a category',
        description:
            'Delete a category and every todo in it.\nRequires demo API key (Authorization: Bearer demo-api-key).\nPass categoryId as a query parameter.\n',
        security: 'bearer',
        parameters: [
            queryParam('deleteCategory', 'categoryId', 'Category id to delete.'),
            uuidRef
        ],
        responses: {
            '200': { description: 'Category deleted. Empty body.' },
            '400': { description: 'Unknown category' },
            '401': { description: 'Missing or wrong API key' }
        }
    },
    {
        method: 'POST',
        path: '/api/todos/create',
        operationId: 'createTodo',
        summary: 'Create a todo',
        description:
            'Create a todo in an existing category. description and categoryId are required.\nOptional dueDate (date or date-time string).\nOptional assignee (free-text name).\nOptional query uuid becomes the todo id. Omit it and the server assigns one.\nReturns { todo } with id, description, done, createdDateTime, categoryId, and optional dueDate/assignee.\n',
        parameters: [uuidRef],
        requestBody: jsonBody('createTodo'),
        responses: {
            '200': jsonOk('createTodo', 'Todo created'),
            '400': { description: 'Unknown category or invalid input' }
        }
    },
    {
        method: 'GET',
        path: '/api/todos/all',
        operationId: 'getAllTodos',
        summary: 'List todos in a category',
        description:
            'List todos of one category. Pass categoryId as a query parameter.\nThe list is ordered by dueDate ascending; todos without dueDate come last.\nEach item has id, description, done, and optional dueDate/assignee.\n',
        parameters: [
            queryParam('getAllTodos', 'categoryId', 'Category whose todos are returned.'),
            uuidRef
        ],
        responses: {
            '200': jsonOk('getAllTodos', 'Todo list'),
            '400': { description: 'Invalid input' }
        }
    },
    {
        method: 'PUT',
        path: '/api/todos/toggle',
        operationId: 'toggleTodo',
        summary: 'Toggle a todo',
        description:
            'Flip done for one todo. Pass todoId as a query parameter.\nA second call flips it back.\nThe todo must already exist.\nReturns { todo } with the updated done flag.\n',
        parameters: [
            queryParam('toggleTodo', 'todoId', 'Id of the todo to toggle.', 'todo-1'),
            uuidRef
        ],
        responses: {
            '200': jsonOk('toggleTodo', 'Todo toggled'),
            '400': { description: 'Unknown todo' }
        }
    },
    {
        method: 'PUT',
        path: '/api/todos/toggle-all',
        operationId: 'toggleAll',
        summary: 'Toggle all todos in a category',
        description:
            'Toggle every todo in a category. Pass categoryId as a query parameter.\nWhen any todo is open, every open todo becomes done and done todos stay done.\nWhen every todo is done, every todo becomes open.\nThe category must already exist.\n',
        parameters: [
            queryParam('toggleAll', 'categoryId', 'Category whose todos are toggled.'),
            uuidRef
        ],
        responses: {
            '200': { description: 'Todos toggled. Empty body.' },
            '400': { description: 'Unknown category' }
        }
    },
    {
        method: 'PUT',
        path: '/api/todos/update',
        operationId: 'updateTodo',
        summary: 'Update a todo',
        description:
            'Replace description and optional dueDate of one todo.\ntodoId and description are required in the body.\nCall getAllTodos to see the update.\n',
        parameters: [uuidRef],
        requestBody: jsonBody('updateTodo'),
        responses: {
            '200': { description: 'Todo updated. Empty body.' },
            '400': { description: 'Unknown todo or invalid input' }
        }
    },
    {
        method: 'DELETE',
        path: '/api/todos/delete',
        operationId: 'deleteTodo',
        summary: 'Delete a todo',
        description:
            'Delete one todo. Pass todoId as a query parameter.\nThe todo no longer appears in getAllTodos.\n',
        parameters: [
            queryParam('deleteTodo', 'todoId', 'Id of the todo to delete.', 'todo-1'),
            uuidRef
        ],
        responses: {
            '200': { description: 'Todo deleted. Empty body.' },
            '400': { description: 'Invalid input' }
        }
    },
    {
        method: 'DELETE',
        path: '/api/todos/clear-done',
        operationId: 'clearDone',
        summary: 'Clear done todos',
        description:
            'Delete every done todo in a category. Open todos stay.\nPass categoryId as a query parameter.\nThe category must already exist.\n',
        parameters: [
            queryParam('clearDone', 'categoryId', 'Category whose done todos are deleted.'),
            uuidRef
        ],
        responses: {
            '200': { description: 'Done todos removed. Empty body.' },
            '400': { description: 'Unknown category' }
        }
    },
    {
        method: 'GET',
        path: '/api/users/names',
        operationId: 'getUserNames',
        summary: 'List suggested user names',
        description:
            'Return the hardcoded list of suggested assignee names.\nUsed by the UI for assignee autocomplete; createTodo still accepts free-text assignee.\n',
        parameters: [uuidRef],
        responses: {
            '200': jsonOk('getUserNames', 'Suggested names')
        }
    }
];
