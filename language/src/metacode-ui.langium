grammar MetacodeUi

import "./metacode";

entry UiFile:
    imports+=UiImport*
    ('flavour' flavour=ID)?
    state=UiState
    nodes+=UiNode*;

UiImport:
    'import' module=[MetacodeFile:ID];

UiState:
    'state' '{' queries+=UiStateQuery* '}';

UiStateQuery:
    name=ID;

UiNode:
    UiList | UiIf | UiForm | UiLeafControl;

UiList:
    'list' name=UiIdent 'from' query=ID '.' field=UiIdent '{'
        nodes+=UiNode*
    '}';

UiIf:
    'if' left=UiPath (op=UiCompareOp right=UiCompareValue)? '{'
        nodes+=UiNode*
    '}';

UiCompareOp returns string:
    '==' | '!=';

UiCompareValue:
    UiPath | UiLiteral;

UiPath:
    head=ID ('.' fields+=UiIdent)+;

UiLeafControl:
    kind=WidgetKind name=UiIdent ('(' params+=UiParam (',' params+=UiParam)* ')')? '{'
        displays+=UiDisplay*
        events+=UiEvent*
    '}';

UiForm:
    'form' name=UiIdent ('(' params+=UiParam (',' params+=UiParam)* ')')? '{'
        fields+=UiFormField*
        events+=UiEvent*
    '}';

UiFormField:
    kind=WidgetKind name=UiIdent '{'
        displays+=UiDisplay*
        events+=UiEvent*
    '}';

UiDisplay:
    attr=UiDisplayAttr 'from' source=UiPath;

UiDisplayAttr returns string:
    'value' | 'checked' | 'label';

WidgetKind returns string:
    'textField' | 'datePicker' | 'checkbox' | 'button' | 'custom';

UiParam:
    name=UiIdent ':' type=UiType;

UiType returns string:
    'String' | 'Integer' | 'Boolean';

UiEvent:
    'on' event=UiEventKind '->' module=[MetacodeFile:ID] '.' command=ID bindings=UiBindings?;

UiEventKind returns string:
    'click' | 'dblclick' | 'input' | 'change' | 'keydown' | 'submit';

UiBindings:
    '(' bindings+=UiBinding (',' bindings+=UiBinding)* ')';

UiBinding:
    param=UiIdent 'from' source=UiSource;

UiSource:
    UiEventSource | UiFormSource | UiControlSource | UiPath | UiLiteral;

UiEventSource:
    'event' '.' field=UiEventField;

UiEventField returns string:
    'value' | 'keyCode' | 'checked';

UiFormSource:
    'form' '.' field=UiIdent;

UiControlSource:
    'control' '.' field=UiIdent;

UiIdent returns string:
    ID | UiKeyword;

UiKeyword returns string:
    'checkbox' | 'dblclick' | 'Boolean' | 'checked' | 'control' | 'flavour' | 'Integer'
    | 'keyCode' | 'keydown' | 'button' | 'change' | 'import' | 'String' | 'submit'
    | 'click' | 'event' | 'false' | 'input' | 'value' | 'form' | 'from' | 'true' | 'on'
    | 'textField' | 'datePicker' | 'custom' | 'list' | 'if' | 'label' | 'state';

UiLiteral:
    string=STRING | int=INT | bool=UiBoolean;

UiBoolean returns string:
    'true' | 'false';
