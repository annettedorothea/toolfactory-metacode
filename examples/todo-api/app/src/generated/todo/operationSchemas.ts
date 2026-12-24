export const namedSchemas = 
{
    "Category": {
        "type": "object",
        "properties": {
            "categoryId": {
                "type": "string"
            },
            "name": {
                "type": "string"
            }
        },
        "required": [
            "categoryId",
            "name"
        ]
    },
    "Todo": {
        "type": "object",
        "properties": {
            "id": {
                "type": "string"
            },
            "description": {
                "type": "string"
            },
            "done": {
                "type": "boolean"
            },
            "createdDateTime": {
                "type": "string",
                "format": "date-time"
            },
            "updatedDateTime": {
                "type": "string",
                "format": "date-time"
            },
            "dueDate": {
                "type": "string",
                "format": "date-time"
            },
            "assignee": {
                "type": "string"
            },
            "categoryId": {
                "type": "string"
            }
        },
        "required": [
            "id",
            "description",
            "done",
            "createdDateTime",
            "categoryId"
        ]
    },
    "TodoItem": {
        "type": "object",
        "properties": {
            "id": {
                "type": "string"
            },
            "description": {
                "type": "string"
            },
            "done": {
                "type": "boolean"
            },
            "createdDateTime": {
                "type": "string",
                "format": "date-time"
            },
            "dueDate": {
                "type": "string",
                "format": "date-time"
            },
            "assignee": {
                "type": "string"
            },
            "dueStatus": {
                "type": "string"
            }
        },
        "required": [
            "id",
            "description",
            "done",
            "createdDateTime",
            "dueStatus"
        ]
    },
    "CategoryByNameResult": {
        "type": "object",
        "properties": {
            "found": {
                "type": "boolean"
            },
            "category": {
                "$ref": "#/components/schemas/Category"
            }
        },
        "required": [
            "found"
        ]
    },
    "TodoByIdResult": {
        "type": "object",
        "properties": {
            "found": {
                "type": "boolean"
            },
            "todo": {
                "$ref": "#/components/schemas/Todo"
            }
        },
        "required": [
            "found"
        ]
    }
} as const;

export const operationSchemas = 
{
    "createCategory": {
        "input": {
            "type": "object",
            "properties": {
                "name": {
                    "type": "string"
                }
            },
            "required": [
                "name"
            ]
        },
        "output": {
            "type": "object",
            "properties": {
                "category": {
                    "$ref": "#/components/schemas/Category"
                }
            },
            "required": [
                "category"
            ]
        }
    },
    "updateCategory": {
        "input": {
            "type": "object",
            "properties": {
                "categoryId": {
                    "type": "string"
                },
                "name": {
                    "type": "string"
                }
            },
            "required": [
                "categoryId",
                "name"
            ]
        },
        "output": {
            "type": "object",
            "properties": {
                "category": {
                    "$ref": "#/components/schemas/Category"
                }
            },
            "required": [
                "category"
            ]
        }
    },
    "deleteCategory": {
        "input": {
            "type": "object",
            "properties": {
                "categoryId": {
                    "type": "string"
                }
            },
            "required": [
                "categoryId"
            ]
        }
    },
    "notifyTodoCreated": {
        "input": {
            "type": "object",
            "properties": {
                "description": {
                    "type": "string"
                }
            },
            "required": [
                "description"
            ]
        }
    },
    "createTodo": {
        "input": {
            "type": "object",
            "properties": {
                "description": {
                    "type": "string"
                },
                "categoryId": {
                    "type": "string"
                },
                "dueDate": {
                    "type": "string",
                    "format": "date-time"
                },
                "assignee": {
                    "type": "string"
                }
            },
            "required": [
                "description",
                "categoryId"
            ]
        },
        "output": {
            "type": "object",
            "properties": {
                "todo": {
                    "$ref": "#/components/schemas/Todo"
                }
            },
            "required": [
                "todo"
            ]
        }
    },
    "toggleTodo": {
        "input": {
            "type": "object",
            "properties": {
                "todoId": {
                    "type": "string"
                }
            },
            "required": [
                "todoId"
            ]
        },
        "output": {
            "type": "object",
            "properties": {
                "todo": {
                    "$ref": "#/components/schemas/Todo"
                }
            },
            "required": [
                "todo"
            ]
        }
    },
    "toggleAll": {
        "input": {
            "type": "object",
            "properties": {
                "categoryId": {
                    "type": "string"
                }
            },
            "required": [
                "categoryId"
            ]
        }
    },
    "updateTodo": {
        "input": {
            "type": "object",
            "properties": {
                "todoId": {
                    "type": "string"
                },
                "description": {
                    "type": "string"
                },
                "dueDate": {
                    "type": "string",
                    "format": "date-time"
                }
            },
            "required": [
                "todoId",
                "description"
            ]
        }
    },
    "deleteTodo": {
        "input": {
            "type": "object",
            "properties": {
                "todoId": {
                    "type": "string"
                }
            },
            "required": [
                "todoId"
            ]
        }
    },
    "clearDone": {
        "input": {
            "type": "object",
            "properties": {
                "categoryId": {
                    "type": "string"
                }
            },
            "required": [
                "categoryId"
            ]
        }
    },
    "getAllTodos": {
        "input": {
            "type": "object",
            "properties": {
                "categoryId": {
                    "type": "string"
                }
            },
            "required": [
                "categoryId"
            ]
        },
        "output": {
            "type": "object",
            "properties": {
                "todoList": {
                    "type": "array",
                    "items": {
                        "$ref": "#/components/schemas/TodoItem"
                    }
                }
            },
            "required": [
                "todoList"
            ]
        }
    },
    "getAllCategories": {
        "input": {
            "type": "object",
            "properties": {}
        },
        "output": {
            "type": "object",
            "properties": {
                "categories": {
                    "type": "array",
                    "items": {
                        "$ref": "#/components/schemas/Category"
                    }
                }
            },
            "required": [
                "categories"
            ]
        }
    },
    "getUserNames": {
        "input": {
            "type": "object",
            "properties": {}
        },
        "output": {
            "type": "object",
            "properties": {
                "names": {
                    "type": "array",
                    "items": {
                        "type": "string"
                    }
                }
            },
            "required": [
                "names"
            ]
        }
    }
} as const;
