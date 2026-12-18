export const namedSchemas = 
{} as const;

export const operationSchemas = 
{
    "log": {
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
    }
} as const;
