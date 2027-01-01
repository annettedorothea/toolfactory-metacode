import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { formatGeneratedJson } from './json-pretty.js';

describe('formatGeneratedJson', () => {
    it('collapses primitive arrays that fit printWidth and keeps objects expanded', () => {
        assert.equal(
            formatGeneratedJson({
                allowedEvents: ['input', 'change', 'keydown'],
                display: [{ attr: 'value', from: 'todoView.draft' }],
                locator: { dataUi: 'newTodo.description' }
            }),
            `{
    "allowedEvents": ["input", "change", "keydown"],
    "display": [
        {
            "attr": "value",
            "from": "todoView.draft"
        }
    ],
    "locator": {
        "dataUi": "newTodo.description"
    }
}
`
        );
    });

    it('keeps primitive arrays expanded when the line exceeds printWidth', () => {
        const events = Array.from({ length: 12 }, (_, i) => `eventName${i}`);
        assert.equal(
            formatGeneratedJson({ allowedEvents: events }),
            `{
    "allowedEvents": [
        "eventName0",
        "eventName1",
        "eventName2",
        "eventName3",
        "eventName4",
        "eventName5",
        "eventName6",
        "eventName7",
        "eventName8",
        "eventName9",
        "eventName10",
        "eventName11"
    ]
}
`
        );
    });
});
