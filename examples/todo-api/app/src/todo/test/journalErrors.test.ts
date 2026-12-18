import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { openTestTodoDb } from '../../adapters/sqlite/todoDb.js';
import type { Journal } from '../../generated/journal/journal.js';
import { executeGetUserNames } from '../../generated/todo/queries/getUserNames.js';
import { BAG_VERSION } from '../../generated/todo/todoTypes.js';
import { baseDeps } from './deps.js';

describe('journal errors', () => {
    it('a failing error-journal write does not replace the query error', async () => {
        const journal: Journal = {
            write(record) {
                if (record.error !== undefined) {
                    throw new Error('journal down');
                }
            }
        };
        const deps = {
            ...baseDeps(openTestTodoDb(), {
                gateways: {
                    async listUserNames() {
                        throw new Error('gateway down');
                    }
                }
            }),
            journal
        };

        await assert.rejects(
            () => executeGetUserNames({ id: 'q', timestamp: 't', bagVersion: BAG_VERSION }, deps),
            /gateway down/
        );
    });
});
