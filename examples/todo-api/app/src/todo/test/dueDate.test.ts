import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { isDueDate } from '../dueDate.js';

describe('isDueDate', () => {
    it('accepts calendar days and ISO date-times', () => {
        assert.equal(isDueDate('2026-01-02'), true);
        assert.equal(isDueDate('2024-02-29'), true);
        assert.equal(isDueDate('2026-01-02T12:00:00.000Z'), true);
    });

    it('rejects garbage and impossible days', () => {
        assert.equal(isDueDate('xxx'), false);
        assert.equal(isDueDate('2026-02-31'), false);
        assert.equal(isDueDate('2026-13-01'), false);
        assert.equal(isDueDate('2026-1-2'), false);
    });
});
