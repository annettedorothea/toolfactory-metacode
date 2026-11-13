import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { computeDueStatus } from '../getAllTodosFunctions.js';

describe('computeDueStatus', () => {
    it('maps dueDate relative to call timestamp', () => {
        assert.equal(computeDueStatus(undefined, false, '2026-11-13T12:00:00.000Z'), 'none');
        assert.equal(computeDueStatus('2026-11-10', true, '2026-11-13T12:00:00.000Z'), 'none');
        assert.equal(computeDueStatus('2026-11-10', false, '2026-11-13T12:00:00.000Z'), 'overdue');
        assert.equal(computeDueStatus('2026-11-13', false, '2026-11-13T12:00:00.000Z'), 'today');
        assert.equal(computeDueStatus('2026-11-20', false, '2026-11-13T12:00:00.000Z'), 'upcoming');
    });
});
