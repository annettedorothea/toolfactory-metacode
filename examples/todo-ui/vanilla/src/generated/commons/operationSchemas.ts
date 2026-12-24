export const namedSchemas = 
{
    "ErrorLookup": {
        "type": "object",
        "properties": {
            "error": {
                "type": "object",
                "properties": {
                    "message": {
                        "type": "string"
                    },
                    "status": {
                        "type": "integer"
                    },
                    "kind": {
                        "type": "string"
                    },
                    "code": {
                        "type": "string"
                    }
                },
                "required": [
                    "message"
                ]
            }
        }
    }
} as const;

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
                }
            },
            "required": [
                "categoryId"
            ]
        }
    },
    "showError": {
        "input": {
            "type": "object",
            "properties": {
                "error": {
                    "type": "object",
                    "properties": {
                        "message": {
                            "type": "string"
                        },
                        "status": {
                            "type": "integer"
                        },
                        "kind": {
                            "type": "string"
                        },
                        "code": {
                            "type": "string"
                        }
                    },
                    "required": [
                        "message"
                    ]
                }
            },
            "required": [
                "error"
            ]
        }
    },
    "clearError": {
        "input": {
            "type": "object",
            "properties": {}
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
                }
            },
            "required": [
                "categoryId",
                "categoryName",
                "filter"
            ]
        }
    },
    "shellView": {
        "input": {
            "type": "object",
            "properties": {}
        },
        "output": {
            "type": "object",
            "properties": {
                "loading": {
                    "type": "boolean"
                },
                "error": {
                    "type": "object",
                    "properties": {
                        "message": {
                            "type": "string"
                        },
                        "status": {
                            "type": "integer"
                        },
                        "kind": {
                            "type": "string"
                        },
                        "code": {
                            "type": "string"
                        }
                    },
                    "required": [
                        "message"
                    ]
                }
            },
            "required": [
                "loading"
            ]
        }
    }
} as const;
