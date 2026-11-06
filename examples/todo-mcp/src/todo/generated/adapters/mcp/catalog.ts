export type ToolInputSchema = {
    type: 'object';
    properties?: Record<string, object>;
    required?: string[];
    additionalProperties?: boolean;
};

export type CatalogEntry = {
    toolName: string;
    title: string;
    description: string;
    access: 'public' | 'protected';
    annotations?: {
        readOnlyHint?: boolean;
        destructiveHint?: boolean;
        idempotentHint?: boolean;
        openWorldHint?: boolean;
    };
    inputSchema: ToolInputSchema;
};

export const catalog: CatalogEntry[] = [
    {
        toolName: 'createCategory',
        title: 'Create a category',
        description:
            'Create a category. categoryId is required.\nA fresh server already has the category defaultCategory.\nOptional query uuid sets the internal id of this call. Omit it and the server assigns one.\nReturns { category: { categoryId } }.',
        access: 'public',
        annotations: {
            destructiveHint: false,
            openWorldHint: true
        },
        inputSchema: {
            type: 'object',
            properties: {
                uuid: {
                    type: 'string',
                    description: 'Optional id of this call. Omit it and the server assigns one.'
                },
                categoryId: {
                    type: 'string',
                    description: 'Category id to create.'
                }
            },
            required: ['categoryId'],
            additionalProperties: true
        }
    },
    {
        toolName: 'createTodo',
        title: 'Create a todo',
        description:
            'Create a todo in an existing category. description and categoryId are required.\nThe category must already exist, including defaultCategory.\nOptional query uuid becomes the todo id. Omit it and the server assigns one.\nReturns { todo } with id, description, done, createdDateTime, and categoryId.',
        access: 'public',
        annotations: {
            destructiveHint: false,
            openWorldHint: true
        },
        inputSchema: {
            type: 'object',
            properties: {
                uuid: {
                    type: 'string',
                    description: 'Optional id of this call. Omit it and the server assigns one.'
                },
                description: {
                    type: 'string',
                    description: 'Todo text.'
                },
                categoryId: {
                    type: 'string',
                    description: 'Existing category id.'
                }
            },
            required: ['description', 'categoryId'],
            additionalProperties: true
        }
    },
    {
        toolName: 'getAllTodos',
        title: 'List todos',
        description:
            'List todos of one category. Pass categoryId as a query parameter.\nThe list is ordered by creation time.\nEach item has id, description, and done.',
        access: 'public',
        annotations: {
            readOnlyHint: true,
            idempotentHint: true,
            openWorldHint: true
        },
        inputSchema: {
            type: 'object',
            properties: {
                categoryId: {
                    type: 'string',
                    description: 'Category whose todos are returned.'
                },
                uuid: {
                    type: 'string',
                    description: 'Optional id of this call. Omit it and the server assigns one.'
                }
            },
            required: ['categoryId'],
            additionalProperties: true
        }
    },
    {
        toolName: 'toggleTodo',
        title: 'Toggle a todo',
        description:
            'Flip done for one todo. Pass id as a query parameter.\nA second call flips it back.\nThe todo must already exist.\nReturns { todo } with the updated done flag.',
        access: 'public',
        annotations: {
            destructiveHint: true,
            idempotentHint: false,
            openWorldHint: true
        },
        inputSchema: {
            type: 'object',
            properties: {
                id: {
                    type: 'string',
                    description: 'Id of the todo to toggle.'
                },
                uuid: {
                    type: 'string',
                    description: 'Optional id of this call. Omit it and the server assigns one.'
                }
            },
            required: ['id'],
            additionalProperties: true
        }
    },
    {
        toolName: 'toggleAll',
        title: 'Toggle all todos in a category',
        description:
            'Toggle every todo in a category. Pass categoryId as a query parameter.\nWhen any todo is open, every open todo becomes done and done todos stay done.\nWhen every todo is done, every todo becomes open.\nThe category must already exist.',
        access: 'public',
        annotations: {
            destructiveHint: true,
            idempotentHint: false,
            openWorldHint: true
        },
        inputSchema: {
            type: 'object',
            properties: {
                categoryId: {
                    type: 'string',
                    description: 'Category whose todos are toggled.'
                },
                uuid: {
                    type: 'string',
                    description: 'Optional id of this call. Omit it and the server assigns one.'
                }
            },
            required: ['categoryId'],
            additionalProperties: true
        }
    },
    {
        toolName: 'updateTodo',
        title: 'Update a todo description',
        description:
            'Replace the description of one todo. id and description are required in the body.\nCall getAllTodos to see the new description.',
        access: 'public',
        annotations: {
            destructiveHint: true,
            idempotentHint: true,
            openWorldHint: true
        },
        inputSchema: {
            type: 'object',
            properties: {
                uuid: {
                    type: 'string',
                    description: 'Optional id of this call. Omit it and the server assigns one.'
                },
                id: {
                    type: 'string',
                    description: 'Todo id to update.'
                },
                description: {
                    type: 'string',
                    description: 'New todo text.'
                }
            },
            required: ['id', 'description'],
            additionalProperties: true
        }
    },
    {
        toolName: 'deleteTodo',
        title: 'Delete a todo',
        description:
            'Delete one todo. Pass id as a query parameter.\nThe todo no longer appears in getAllTodos.',
        access: 'public',
        annotations: {
            destructiveHint: true,
            idempotentHint: true,
            openWorldHint: true
        },
        inputSchema: {
            type: 'object',
            properties: {
                id: {
                    type: 'string',
                    description: 'Id of the todo to delete.'
                },
                uuid: {
                    type: 'string',
                    description: 'Optional id of this call. Omit it and the server assigns one.'
                }
            },
            required: ['id'],
            additionalProperties: true
        }
    },
    {
        toolName: 'clearDone',
        title: 'Clear done todos',
        description:
            'Delete every done todo in a category. Open todos stay.\nPass categoryId as a query parameter.\nThe category must already exist.',
        access: 'public',
        annotations: {
            destructiveHint: true,
            idempotentHint: true,
            openWorldHint: true
        },
        inputSchema: {
            type: 'object',
            properties: {
                categoryId: {
                    type: 'string',
                    description: 'Category whose done todos are deleted.'
                },
                uuid: {
                    type: 'string',
                    description: 'Optional id of this call. Omit it and the server assigns one.'
                }
            },
            required: ['categoryId'],
            additionalProperties: true
        }
    },
    {
        toolName: 'whoami',
        title: 'Who am I',
        description:
            'Return the authenticated identity for the current OAuth bearer credential after resolveCredential. Shape depends on handwritten whoami.ts.',
        access: 'protected',
        annotations: {
            readOnlyHint: true,
            idempotentHint: true,
            openWorldHint: false
        },
        inputSchema: {
            type: 'object',
            properties: {},
            additionalProperties: true
        }
    }
];

export const mcpServerName = 'toolfactory-mcp-todo';
export const mcpServerVersion = '0.0.1';
