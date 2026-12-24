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
            },
            "canMutate": {
                "type": "boolean"
            }
        },
        "required": [
            "id",
            "description",
            "done",
            "createdDateTime",
            "dueStatus",
            "canMutate"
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
            "properties": {}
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
                }
            },
            "required": [
                "keyCode"
            ]
        }
    },
    "createTodo": {
        "input": {
            "type": "object",
            "properties": {}
        }
    },
    "submitCreateTodo": {
        "input": {
            "type": "object",
            "properties": {}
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
        }
    },
    "toggleAll": {
        "input": {
            "type": "object",
            "properties": {}
        }
    },
    "editTodo": {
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
                }
            },
            "required": [
                "keyCode"
            ]
        }
    },
    "updateTodo": {
        "input": {
            "type": "object",
            "properties": {}
        }
    },
    "submitUpdateTodo": {
        "input": {
            "type": "object",
            "properties": {}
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
            "properties": {}
        }
    },
    "todoView": {
        "input": {
            "type": "object",
            "properties": {}
        },
        "output": {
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
                },
                "draft": {
                    "type": "string"
                },
                "draftDueDate": {
                    "type": "string"
                },
                "draftAssignee": {
                    "type": "string"
                },
                "editingId": {
                    "type": "string"
                },
                "editedDescription": {
                    "type": "string"
                },
                "editedDueDate": {
                    "type": "string"
                },
                "todos": {
                    "type": "array",
                    "items": {
                        "$ref": "#/components/schemas/TodoItem"
                    }
                },
                "visibleTodos": {
                    "type": "array",
                    "items": {
                        "$ref": "#/components/schemas/TodoItem"
                    }
                },
                "userNames": {
                    "type": "array",
                    "items": {
                        "type": "string"
                    }
                },
                "itemsLeftLabel": {
                    "type": "string"
                },
                "allDone": {
                    "type": "boolean"
                },
                "loading": {
                    "type": "boolean"
                },
                "loggedIn": {
                    "type": "boolean"
                },
                "canCreateOwn": {
                    "type": "boolean"
                },
                "canAssignOthers": {
                    "type": "boolean"
                }
            },
            "required": [
                "categoryId",
                "categoryName",
                "filter",
                "draft",
                "draftDueDate",
                "draftAssignee",
                "editingId",
                "editedDescription",
                "editedDueDate",
                "todos",
                "visibleTodos",
                "userNames",
                "itemsLeftLabel",
                "allDone",
                "loading",
                "loggedIn",
                "canCreateOwn",
                "canAssignOthers"
            ]
        }
    }
} as const;
