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
    "selectCategory": {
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
