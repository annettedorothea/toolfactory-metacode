export const namedSchemas = 
{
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
    "UserNamesResult": {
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
    },
    "TodoListResult": {
        "type": "object",
        "properties": {
            "found": {
                "type": "boolean"
            },
            "todoList": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/TodoItem"
                }
            }
        },
        "required": [
            "found",
            "todoList"
        ]
    }
} as const;

export const operationSchemas = 
{
    "reloadTodos": {
        "input": {
            "type": "object",
            "properties": {
                "categoryId": {
                    "type": "string"
                },
                "categoryName": {
                    "type": "string"
                },
                "filter": {
                    "type": "string"
                }
            },
            "required": [
                "categoryId",
                "categoryName",
                "filter"
            ]
        }
    },
    "loadUserNames": {
        "input": {
            "type": "object",
            "properties": {}
        }
    },
    "newTodoChanged": {
        "input": {
            "type": "object",
            "properties": {
                "value": {
                    "type": "string"
                }
            },
            "required": [
                "value"
            ]
        }
    },
    "newTodoDueDateChanged": {
        "input": {
            "type": "object",
            "properties": {
                "value": {
                    "type": "string"
                }
            },
            "required": [
                "value"
            ]
        }
    },
    "newTodoAssigneeChanged": {
        "input": {
            "type": "object",
            "properties": {
                "value": {
                    "type": "string"
                }
            },
            "required": [
                "value"
            ]
        }
    },
    "newTodoKeyPressed": {
        "input": {
            "type": "object",
            "properties": {
                "keyCode": {
                    "type": "integer"
                },
                "description": {
                    "type": "string"
                },
                "dueDate": {
                    "type": "string"
                },
                "assignee": {
                    "type": "string"
                },
                "categoryId": {
                    "type": "string"
                },
                "categoryName": {
                    "type": "string"
                },
                "filter": {
                    "type": "string"
                }
            },
            "required": [
                "keyCode",
                "description",
                "dueDate",
                "assignee",
                "categoryId",
                "categoryName",
                "filter"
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
                "dueDate": {
                    "type": "string"
                },
                "assignee": {
                    "type": "string"
                },
                "categoryId": {
                    "type": "string"
                },
                "categoryName": {
                    "type": "string"
                },
                "filter": {
                    "type": "string"
                }
            },
            "required": [
                "description",
                "dueDate",
                "assignee",
                "categoryId",
                "categoryName",
                "filter"
            ]
        }
    },
    "submitCreateTodo": {
        "input": {
            "type": "object",
            "properties": {
                "description": {
                    "type": "string"
                },
                "dueDate": {
                    "type": "string"
                },
                "assignee": {
                    "type": "string"
                },
                "categoryId": {
                    "type": "string"
                },
                "categoryName": {
                    "type": "string"
                },
                "filter": {
                    "type": "string"
                }
            },
            "required": [
                "description",
                "dueDate",
                "assignee",
                "categoryId",
                "categoryName",
                "filter"
            ]
        }
    },
    "toggleTodo": {
        "input": {
            "type": "object",
            "properties": {
                "todoId": {
                    "type": "string"
                },
                "categoryId": {
                    "type": "string"
                },
                "categoryName": {
                    "type": "string"
                },
                "filter": {
                    "type": "string"
                }
            },
            "required": [
                "todoId",
                "categoryId",
                "categoryName",
                "filter"
            ]
        }
    },
    "toggleAll": {
        "input": {
            "type": "object",
            "properties": {
                "categoryId": {
                    "type": "string"
                },
                "categoryName": {
                    "type": "string"
                },
                "filter": {
                    "type": "string"
                }
            },
            "required": [
                "categoryId",
                "categoryName",
                "filter"
            ]
        }
    },
    "editTodo": {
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
                    "type": "string"
                }
            },
            "required": [
                "todoId",
                "description",
                "dueDate"
            ]
        }
    },
    "editedTodoChanged": {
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
    "editedTodoDueDateChanged": {
        "input": {
            "type": "object",
            "properties": {
                "dueDate": {
                    "type": "string"
                }
            },
            "required": [
                "dueDate"
            ]
        }
    },
    "editedTodoKeyPressed": {
        "input": {
            "type": "object",
            "properties": {
                "keyCode": {
                    "type": "integer"
                },
                "todoId": {
                    "type": "string"
                },
                "description": {
                    "type": "string"
                },
                "dueDate": {
                    "type": "string"
                },
                "categoryId": {
                    "type": "string"
                },
                "categoryName": {
                    "type": "string"
                },
                "filter": {
                    "type": "string"
                }
            },
            "required": [
                "keyCode",
                "todoId",
                "description",
                "dueDate",
                "categoryId",
                "categoryName",
                "filter"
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
                    "type": "string"
                },
                "categoryId": {
                    "type": "string"
                },
                "categoryName": {
                    "type": "string"
                },
                "filter": {
                    "type": "string"
                }
            },
            "required": [
                "todoId",
                "description",
                "dueDate",
                "categoryId",
                "categoryName",
                "filter"
            ]
        }
    },
    "submitUpdateTodo": {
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
                    "type": "string"
                },
                "categoryId": {
                    "type": "string"
                },
                "categoryName": {
                    "type": "string"
                },
                "filter": {
                    "type": "string"
                }
            },
            "required": [
                "todoId",
                "description",
                "dueDate",
                "categoryId",
                "categoryName",
                "filter"
            ]
        }
    },
    "deleteTodo": {
        "input": {
            "type": "object",
            "properties": {
                "todoId": {
                    "type": "string"
                },
                "categoryId": {
                    "type": "string"
                },
                "categoryName": {
                    "type": "string"
                },
                "filter": {
                    "type": "string"
                }
            },
            "required": [
                "todoId",
                "categoryId",
                "categoryName",
                "filter"
            ]
        }
    },
    "clearDone": {
        "input": {
            "type": "object",
            "properties": {
                "categoryId": {
                    "type": "string"
                },
                "categoryName": {
                    "type": "string"
                },
                "filter": {
                    "type": "string"
                }
            },
            "required": [
                "categoryId",
                "categoryName",
                "filter"
            ]
        }
    }
} as const;
