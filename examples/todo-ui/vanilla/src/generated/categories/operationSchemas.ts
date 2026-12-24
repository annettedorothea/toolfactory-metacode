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
    "CategoriesResult": {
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
    },
    "UpdateCategoryResult": {
        "type": "object",
        "properties": {
            "ok": {
                "type": "boolean"
            },
            "conflict": {
                "type": "boolean"
            },
            "category": {
                "$ref": "#/components/schemas/Category"
            }
        },
        "required": [
            "ok",
            "conflict"
        ]
    }
} as const;

export const operationSchemas = 
{
    "loadForRoute": {
        "input": {
            "type": "object",
            "properties": {
                "categoryName": {
                    "type": "string"
                },
                "filter": {
                    "type": "string"
                }
            },
            "required": [
                "categoryName",
                "filter"
            ]
        }
    },
    "newCategoryChanged": {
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
    "newCategoryKeyPressed": {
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
    "createCategory": {
        "input": {
            "type": "object",
            "properties": {}
        }
    },
    "submitCreateCategory": {
        "input": {
            "type": "object",
            "properties": {}
        }
    },
    "editCategory": {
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
    "editedCategoryChanged": {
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
        }
    },
    "editedCategoryKeyPressed": {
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
    "renameCategory": {
        "input": {
            "type": "object",
            "properties": {}
        }
    },
    "submitRenameCategory": {
        "input": {
            "type": "object",
            "properties": {}
        }
    },
    "removeCategory": {
        "input": {
            "type": "object",
            "properties": {
                "targetCategoryId": {
                    "type": "string"
                }
            },
            "required": [
                "targetCategoryId"
            ]
        }
    },
    "categoryView": {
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
                "categories": {
                    "type": "array",
                    "items": {
                        "$ref": "#/components/schemas/Category"
                    }
                },
                "categoryDraft": {
                    "type": "string"
                },
                "editingCategoryId": {
                    "type": "string"
                },
                "editedCategoryName": {
                    "type": "string"
                },
                "canManageCategories": {
                    "type": "boolean"
                }
            },
            "required": [
                "categoryId",
                "categories",
                "categoryDraft",
                "editingCategoryId",
                "editedCategoryName",
                "canManageCategories"
            ]
        }
    }
} as const;
