grammar MetacodeApi

import "./metacode";

entry ApiFile:
    imports+=ApiImport*
    ('base' base=STRING)?
    ('openapi' openapi=STRING)?
    info=ApiInfo?
    operations+=HttpOperation*;

ApiImport:
    'import' module=[MetacodeFile:ID];

ApiInfo:
    'info' '{' fields+=InfoField* '}';

InfoField:
    name=ID ':' value=STRING;

HttpOperation:
    method=HttpMethod path=STRING '{'
        members+=HttpMember*
    '}';

HttpMethod returns string:
    'GET' | 'POST' | 'PUT' | 'DELETE';

HttpMember:
    ParamsBlock | MapsClause | AuthClause | SummaryClause | DescriptionClause;

ParamsBlock:
    'params' '{' params+=ParamDecl* '}';

ParamDecl:
    location=ParamLocation names+=ParamName (',' names+=ParamName)*;

ParamLocation returns string:
    'query' | 'path' | 'body';

ParamName:
    name=ParamIdent optional?='?'?;

ParamIdent returns string:
    ID | ApiKeyword;

ApiKeyword returns string:
    'description' | 'summary' | 'query' | 'path' | 'body' | 'params' | 'maps'
    | 'auth' | 'base' | 'info' | 'import' | 'openapi' | 'bearer';

MapsClause:
    'maps' module=[MetacodeFile:ID] '.' operation=ID;

AuthClause:
    'auth' scheme='bearer';

SummaryClause:
    'summary' ':' summary=STRING;

DescriptionClause:
    'description' ':' description=ApiText;

ApiText returns string:
    STRING | MULTILINE_STRING;

terminal MULTILINE_STRING: /'''[\s\S]*?'''/;
