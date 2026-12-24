export const namedSchemas = 
{
    "AuthSession": {
        "type": "object",
        "properties": {
            "customerId": {
                "type": "string"
            },
            "role": {
                "type": "string"
            },
            "token": {
                "type": "string"
            }
        },
        "required": [
            "customerId",
            "role",
            "token"
        ]
    },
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
    "startLogin": {
        "input": {
            "type": "object",
            "properties": {}
        }
    },
    "completeLogin": {
        "input": {
            "type": "object",
            "properties": {
                "search": {
                    "type": "string"
                }
            },
            "required": [
                "search"
            ]
        }
    },
    "logout": {
        "input": {
            "type": "object",
            "properties": {}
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
                },
                "loggedIn": {
                    "type": "boolean"
                },
                "sessionLabel": {
                    "type": "string"
                }
            },
            "required": [
                "loading",
                "loggedIn",
                "sessionLabel"
            ]
        }
    }
} as const;
