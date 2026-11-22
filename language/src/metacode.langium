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
        steps+=(AssignStep | EnsureStep)*
        outcomes+=On+
    '}';

Query:
    'query' name=ID '(' (params+=Field (',' params+=Field)*)? ')' ':' returnType=TypeBody '{'
        ('title' ':' title=STRING)?
        ('description' ':' description=STRING)?
        pins+=Pin*
        steps+=(AssignStep | EnsureStep)*
    '}';

Pin:
    'pin' name=Name ':' (kind='Uuid' | type=TypeExpr);

AssignStep:
    bagName=Name ':' bagType=TypeExpr '=' (
        'lookups' '.' lookup=[LookupFunction:ID]
      | 'gateways' '.' gateway=[GatewayFunction:ID]
      | compute='compute'
      | lit=Literal
      | path+=Name ('.' path+=Name)*
    );

Literal:
    bool=('true' | 'false')
  | int=INT
  | float=FLOAT
  | str=STRING
  ;

EnsureStep:
    'ensure' name=ID;

On:
    'on' name=ID '{'
        effects+=EffectBinding*
        (call=Call)?
        (spawn=Spawn)?
    '}';

Call:
    'call' '[' targets+=FollowTarget (',' targets+=FollowTarget)* ']';

Spawn:
    'spawn' '[' targets+=FollowTarget (',' targets+=FollowTarget)* ']';

FollowTarget:
    (module=[MetacodeFile:ID] '.')? command=[Command:ID];

EffectBinding:
    effect=[EffectFunction:ID] (bagName=Name ':' bagType=TypeExpr)?;

Field:
    name=Name ':' type=TypeExpr optional?='?'?;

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

Name returns string:
    ID | 'title' | 'description';

hidden terminal WS: /\s+/;
terminal ID: /[_a-zA-Z][\w_]*/;
terminal INT: /[-+]?\d+/;
terminal FLOAT: /[-+]?\d+\.\d+/;
terminal STRING: /"([^"\\]|\\.)*"/;

hidden terminal ML_COMMENT: /\/\*[\s\S]*?\*\//;
hidden terminal SL_COMMENT: /\/\/[^\n\r]*/;
