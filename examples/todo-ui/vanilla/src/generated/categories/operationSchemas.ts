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
                },
                "name": {
                    "type": "string"
                },
                "filter": {
                    "type": "string"
                }
            },
            "required": [
                "keyCode",
                "name",
                "filter"
            ]
        }
    },
    "createCategory": {
        "input": {
            "type": "object",
            "properties": {
                "name": {
                    "type": "string"
                },
                "filter": {
                    "type": "string"
                }
            },
            "required": [
                "name",
                "filter"
            ]
        }
    },
    "submitCreateCategory": {
        "input": {
            "type": "object",
            "properties": {
                "name": {
                    "type": "string"
                },
                "filter": {
                    "type": "string"
                }
            },
            "required": [
                "name",
                "filter"
            ]
        }
    },
    "editCategory": {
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
                },
                "targetCategoryId": {
                    "type": "string"
                },
                "name": {
                    "type": "string"
                },
                "activeCategoryId": {
                    "type": "string"
                },
                "filter": {
                    "type": "string"
                }
            },
            "required": [
                "keyCode",
                "targetCategoryId",
                "name",
                "activeCategoryId",
                "filter"
            ]
        }
    },
    "renameCategory": {
        "input": {
            "type": "object",
            "properties": {
                "targetCategoryId": {
                    "type": "string"
                },
                "name": {
                    "type": "string"
                },
                "activeCategoryId": {
                    "type": "string"
                },
                "filter": {
                    "type": "string"
                }
            },
            "required": [
                "targetCategoryId",
                "name",
                "activeCategoryId",
                "filter"
            ]
        }
    },
    "submitRenameCategory": {
        "input": {
            "type": "object",
            "properties": {
                "targetCategoryId": {
                    "type": "string"
                },
                "name": {
                    "type": "string"
                },
                "activeCategoryId": {
                    "type": "string"
                },
                "filter": {
                    "type": "string"
                }
            },
            "required": [
                "targetCategoryId",
                "name",
                "activeCategoryId",
                "filter"
            ]
        }
    },
    "removeCategory": {
        "input": {
            "type": "object",
            "properties": {
                "targetCategoryId": {
                    "type": "string"
                },
                "activeCategoryId": {
                    "type": "string"
                },
                "filter": {
                    "type": "string"
                }
            },
            "required": [
                "targetCategoryId",
                "activeCategoryId",
                "filter"
            ]
        }
    }
} as const;
