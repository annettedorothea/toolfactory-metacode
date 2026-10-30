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
        init=Init?
        choose=Choose
    '}';

Query:
    'query' name=ID '(' (params+=Field (',' params+=Field)*)? ')' ':' returnType=TypeBody '{'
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
        gatewayList=ChooseGateways?
        outcomes+=Outcome+
    '}';

SetField:
    'set' name=ID ':' type=TypeExpr;

ChooseGateways:
    'gateways' '{' calls+=GatewayCall (',' calls+=GatewayCall)* '}';

GatewayCall:
    (module=[MetacodeFile:ID] '.')? gateway=[GatewayFunction:ID];

Outcome:
    'outcome' name=ID '{'
        effectList=OutcomeEffects?
        triggers=Triggers?
    '}';

OutcomeEffects:
    'effects' '{' calls+=EffectCall (',' calls+=EffectCall)* '}';

EffectCall:
    (module=[MetacodeFile:ID] '.')? effect=[EffectFunction:ID];

Triggers:
    'triggers' '{' targets+=CommandLink (',' targets+=CommandLink)* '}';

CommandLink:
    (module=[MetacodeFile:ID] '.')? command=[Command:ID];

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
    (module=[MetacodeFile:ID] '.')? decl=[TypeDecl:ID];

hidden terminal WS: /\s+/;
terminal ID: /[_a-zA-Z][\w_]*/;

hidden terminal ML_COMMENT: /\/\*[\s\S]*?\*\//;
hidden terminal SL_COMMENT: /\/\/[^\n\r]*/;
