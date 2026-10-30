grammar Canon

entry CanonFile:
    'module' name=ID
    ('version' version=ID)?
    imports+=Import*
    members+=Member*;

Import:
    'import' module=[CanonFile:ID];

Member:
    TypeDecl | Views | Effects | Operation | Read;

TypeDecl:
    'type' name=ID '{' fields+=Field* '}';

Views:
    'views' '{' functions+=ViewFunction* '}';

ViewFunction:
    name=ID '(' (params+=Field (',' params+=Field)*)? ')' ':' returnType=TypeExpr;

Effects:
    'effects' '{' functions+=EffectFunction* '}';

EffectFunction:
    name=ID '(' (params+=Field (',' params+=Field)*)? ')' (':' returnType=TypeExpr)?;

Operation:
    'operation' name=ID '(' (params+=Field (',' params+=Field)*)? ')' (':' returnType=TypeExpr)? '{'
        init=Init?
        choose=Choose
    '}';

Read:
    'read' name=ID '(' (params+=Field (',' params+=Field)*)? ')' ':' returnType=TypeBody '{'
        init=Init?
        sets+=SetField*
    '}';

Init:
    'init' '{' pins+=Pin* '}';

Pin:
    'pin' name=ID ':' (kind='Uuid' | type=TypeExpr);

Choose:
    'choose' '{'
        sets+=SetField*
        outcomes+=Outcome+
    '}';

SetField:
    'set' name=ID ':' type=TypeExpr;

Outcome:
    'outcome' name=ID '{'
        effectList=OutcomeEffects?
        triggers=Triggers?
    '}';

OutcomeEffects:
    'effects' '{' calls+=EffectCall (',' calls+=EffectCall)* '}';

EffectCall:
    (module=[CanonFile:ID] '.')? effect=[EffectFunction:ID];

Triggers:
    'triggers' '{' targets+=OperationLink (',' targets+=OperationLink)* '}';

OperationLink:
    (module=[CanonFile:ID] '.')? operation=[Operation:ID];

Field:
    name=ID ':' type=TypeExpr optional?='?'?;

TypeExpr:
    primary=PrimaryType (arrays+='[]')*;

PrimaryType:
    Primitive | TypeBody | NamedType;

Primitive:
    kind=('String' | 'Boolean' | 'Integer' | 'Float' | 'DateTime');

TypeBody:
    '{' fields+=Field* '}';

NamedType:
    (module=[CanonFile:ID] '.')? decl=[TypeDecl:ID];

hidden terminal WS: /\s+/;
terminal ID: /[_a-zA-Z][\w_]*/;

hidden terminal ML_COMMENT: /\/\*[\s\S]*?\*\//;
hidden terminal SL_COMMENT: /\/\/[^\n\r]*/;
