grammar Metacode

entry MetacodeFile:
    'module' name=ID
    ('version' version=ID)?
    imports+=Import*
    members+=Member*;

Import:
    'import' module=[MetacodeFile:ID];

Member:
    TypeDecl | Lookups | Effects | Gateways | Command | Query;

TypeDecl:
    'type' name=ID '{' fields+=Field* '}';

Lookups:
    'lookups' '{' functions+=LookupFunction* '}';

LookupFunction:
    name=ID '(' (params+=Field (',' params+=Field)*)? ')' ':' returnType=TypeExpr;

Effects:
    'effects' '{' functions+=EffectFunction* '}';

EffectFunction:
    name=ID '(' (params+=Field (',' params+=Field)*)? ')' (':' returnType=TypeExpr)?;

Gateways:
    'gateways' '{' functions+=GatewayFunction* '}';

GatewayFunction:
    name=ID '(' (params+=Field (',' params+=Field)*)? ')' ':' returnType=TypeExpr;

Command:
    'command' name=ID '(' (params+=Field (',' params+=Field)*)? ')' (':' returnType=TypeExpr)? '{'
        pins+=Pin*
        steps+=(SetField | GatewayStep)*
        outcomes+=On+
    '}';

Query:
    'query' name=ID '(' (params+=Field (',' params+=Field)*)? ')' ':' returnType=TypeBody '{'
        pins+=Pin*
        steps+=(SetField | GatewayStep)*
    '}';

Pin:
    'pin' name=ID ':' (kind='Uuid' | type=TypeExpr);

SetField:
    'set' name=ID ':' type=TypeExpr;

GatewayStep:
    'gateway' gateway=[GatewayFunction:ID] bagName=ID ':' bagType=TypeExpr;

On:
    'on' name=ID '{'
        effects+=EffectBinding*
        (calls=Calls)?
        (spawn=Spawn)?
    '}';

Calls:
    'calls' '(' targets+=[Command:ID] (',' targets+=[Command:ID])* ')';

Spawn:
    'spawn' '(' targets+=[Command:ID] (',' targets+=[Command:ID])* ')';

EffectBinding:
    (module=[MetacodeFile:ID] '.')? effect=[EffectFunction:ID] (bagName=ID ':' bagType=TypeExpr)?;

Field:
    name=ID ':' type=TypeExpr optional?='?'?;

TypeExpr:
    primary=PrimaryType (arrays+='[]')*;

PrimaryType:
    Primitive | TypeBody | NamedType;

Primitive:
    kind=('String' | 'Boolean' | 'Integer' | 'Float' | 'DateTime' | 'Any');

TypeBody:
    '{' fields+=Field* '}';

NamedType:
    (module=[MetacodeFile:ID] '.')? decl=[TypeDecl:ID];

hidden terminal WS: /\s+/;
terminal ID: /[_a-zA-Z][\w_]*/;

hidden terminal ML_COMMENT: /\/\*[\s\S]*?\*\//;
hidden terminal SL_COMMENT: /\/\/[^\n\r]*/;
