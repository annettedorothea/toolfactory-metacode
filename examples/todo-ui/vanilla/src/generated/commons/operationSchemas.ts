export const namedSchemas = 
{} as const;

export const operationSchemas = 
{
    "init": {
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
    "loadApp": {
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
    "changeFilter": {
        "input": {
            "type": "object",
            "properties": {
                "filter": {
                    "type": "string"
                }
            },
            "required": [
                "filter"
            ]
        }
    },
    "selectCategory": {
        "input": {
            "type": "object",
            "properties": {
                "categoryId": {
                    "type": "string"
                },
                "categoryName": {
                    "type": "string"
                }
            },
            "required": [
                "categoryId",
                "categoryName"
            ]
        }
    },
    "routeView": {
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
                "loading": {
                    "type": "boolean"
                }
            },
            "required": [
                "categoryId",
                "categoryName",
                "filter",
                "loading"
            ]
        }
    }
} as const;
