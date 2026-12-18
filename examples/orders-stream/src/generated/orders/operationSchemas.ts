export const namedSchemas = 
{
    "OrderLine": {
        "type": "object",
        "properties": {
            "orderId": {
                "type": "string"
            },
            "kind": {
                "type": "string"
            },
            "categoryId": {
                "type": "string"
            },
            "amount": {
                "type": "number"
            }
        },
        "required": [
            "orderId",
            "kind",
            "categoryId",
            "amount"
        ]
    },
    "CategoryTotal": {
        "type": "object",
        "properties": {
            "categoryId": {
                "type": "string"
            },
            "purchaseCount": {
                "type": "integer"
            },
            "refundCount": {
                "type": "integer"
            },
            "cancelCount": {
                "type": "integer"
            },
            "revenue": {
                "type": "number"
            }
        },
        "required": [
            "categoryId",
            "purchaseCount",
            "refundCount",
            "cancelCount",
            "revenue"
        ]
    }
} as const;

export const operationSchemas = 
{
    "processOrderLine": {
        "input": {
            "type": "object",
            "properties": {
                "orderId": {
                    "type": "string"
                },
                "kind": {
                    "type": "string"
                },
                "categoryId": {
                    "type": "string"
                },
                "amount": {
                    "type": "number"
                }
            },
            "required": [
                "orderId",
                "kind",
                "categoryId",
                "amount"
            ]
        }
    },
    "notifyAlert": {
        "input": {
            "type": "object",
            "properties": {
                "kind": {
                    "type": "string"
                },
                "orderId": {
                    "type": "string"
                }
            },
            "required": [
                "kind",
                "orderId"
            ]
        }
    },
    "getProjection": {
        "input": {
            "type": "object",
            "properties": {}
        },
        "output": {
            "type": "object",
            "properties": {
                "totals": {
                    "type": "array",
                    "items": {
                        "$ref": "#/components/schemas/CategoryTotal"
                    }
                }
            },
            "required": [
                "totals"
            ]
        }
    }
} as const;
