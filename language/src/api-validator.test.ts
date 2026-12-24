import assert from 'node:assert/strict';
import { mkdtemp, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { loadMetacodePaths, hasErrors } from './cli/load.js';

const MCODE = `module todo
version v1
command createTodo(description: String, categoryId: String, dueDate: DateTime?) {
  on success {
  }
}
query getAllTodos(categoryId: String): { todoList: String[] } {
  todoList: String[] = compute
}
`;

const BOOKINGS_MCODE = `module bookings
version v1
query listAllBookings(): { bookings: String[] } {
  bookings: String[] = compute
}
query listBookingsForCustomer(customerId: String): { bookings: String[] } {
  bookings: String[] = compute
}
command updateBooking(bookingId: String, unitId: String?, checkIn: String?, checkOut: String?) {
  on success {
  }
}
command cancelBooking(bookingId: String) {
  on success {
  }
}
`;

async function loadApi(api: string) {
    const root = await mkdtemp(path.join(os.tmpdir(), 'metacode-api-'));
    await writeFile(path.join(root, 'todo.mcode'), MCODE);
    await writeFile(path.join(root, 'todo.api'), api);
    return loadMetacodePaths([root]);
}

async function loadBookingsApi(api: string) {
    const root = await mkdtemp(path.join(os.tmpdir(), 'metacode-api-bookings-'));
    await writeFile(path.join(root, 'bookings.mcode'), BOOKINGS_MCODE);
    await writeFile(path.join(root, 'bookings.api'), api);
    return loadMetacodePaths([root]);
}

describe('api validator', () => {
    it('accepts a thin HTTP mapping onto commands and queries', async () => {
        const loaded = await loadApi(`
import todo
base "/api"
GET "/todos/all" {
  params {
    query categoryId
  }
  maps todo.getAllTodos
}
POST "/todos/create" {
  params {
    body description, categoryId, dueDate?
  }
  maps todo.createTodo
}
`);
        assert.equal(
            hasErrors(loaded.diagnostics),
            false,
            loaded.diagnostics.map((d) => d.message).join('\n')
        );
        assert.equal(loaded.api?.file.operations.length, 2);
    });

    it('rejects maps onto an unknown operation', async () => {
        const loaded = await loadApi(`
import todo
GET "/todos/all" {
  params { query categoryId }
  maps todo.missing
}
`);
        assert.equal(hasErrors(loaded.diagnostics), true);
        assert.ok(
            loaded.diagnostics.some((d) => d.message.includes("Unknown operation 'todo.missing'"))
        );
    });

    it('rejects a missing domain param', async () => {
        const loaded = await loadApi(`
import todo
GET "/todos/all" {
  maps todo.getAllTodos
}
`);
        assert.equal(hasErrors(loaded.diagnostics), true);
        assert.ok(loaded.diagnostics.some((d) => d.message.includes("Missing param 'categoryId'")));
    });

    it('rejects a duplicate route', async () => {
        const loaded = await loadApi(`
import todo
GET "/todos/all" {
  params { query categoryId }
  maps todo.getAllTodos
}
GET "/todos/all" {
  params { query categoryId }
  maps todo.getAllTodos
}
`);
        assert.equal(hasErrors(loaded.diagnostics), true);
        assert.ok(
            loaded.diagnostics.some((d) => d.message.includes('Duplicate operation GET /todos/all'))
        );
    });

    it('rejects an extra param', async () => {
        const loaded = await loadApi(`
import todo
GET "/todos/all" {
  params { query categoryId, extra }
  maps todo.getAllTodos
}
`);
        assert.equal(hasErrors(loaded.diagnostics), true);
        assert.ok(
            loaded.diagnostics.some((d) => d.message.includes("Param 'extra' is not an input"))
        );
    });

    it('accepts path params and PATCH', async () => {
        const loaded = await loadBookingsApi(`
import bookings
GET "/bookings" {
  maps bookings.listAllBookings
}
GET "/bookings/{customerId}" {
  params { path customerId }
  maps bookings.listBookingsForCustomer
}
PATCH "/bookings/{bookingId}" {
  params {
    path bookingId
    body unitId?, checkIn?, checkOut?
  }
  maps bookings.updateBooking
}
DELETE "/bookings/{bookingId}" {
  params { path bookingId }
  maps bookings.cancelBooking
}
`);
        assert.equal(
            hasErrors(loaded.diagnostics),
            false,
            loaded.diagnostics.map((d) => d.message).join('\n')
        );
    });

    it('rejects a path placeholder without a matching path param', async () => {
        const loaded = await loadBookingsApi(`
import bookings
GET "/bookings/{customerId}" {
  maps bookings.listBookingsForCustomer
}
`);
        assert.equal(hasErrors(loaded.diagnostics), true);
        assert.ok(
            loaded.diagnostics.some((d) =>
                d.message.includes("Path placeholder '{customerId}' has no matching path param.")
            )
        );
    });

    it('rejects a path param missing from the template', async () => {
        const loaded = await loadBookingsApi(`
import bookings
GET "/bookings" {
  params { path customerId }
  maps bookings.listBookingsForCustomer
}
`);
        assert.equal(hasErrors(loaded.diagnostics), true);
        assert.ok(
            loaded.diagnostics.some((d) =>
                d.message.includes("Path param 'customerId' is missing from the path template.")
            )
        );
    });

    it('rejects an optional path param', async () => {
        const loaded = await loadBookingsApi(`
import bookings
GET "/bookings/{customerId}" {
  params { path customerId? }
  maps bookings.listBookingsForCustomer
}
`);
        assert.equal(hasErrors(loaded.diagnostics), true);
        assert.ok(
            loaded.diagnostics.some((d) =>
                d.message.includes("Path param 'customerId' cannot be optional.")
            )
        );
    });

    it('rejects an invalid path template', async () => {
        const loaded = await loadBookingsApi(`
import bookings
GET "/bookings/{customer-id}" {
  params { path customerId }
  maps bookings.listBookingsForCustomer
}
`);
        assert.equal(hasErrors(loaded.diagnostics), true);
        assert.ok(loaded.diagnostics.some((d) => d.message.includes('Invalid path template')));
    });

    it('rejects duplicate path templates with different placeholder names', async () => {
        const loaded = await loadBookingsApi(`
import bookings
GET "/bookings/{customerId}" {
  params { path customerId }
  maps bookings.listBookingsForCustomer
}
GET "/bookings/{id}" {
  params { path id }
  maps bookings.listBookingsForCustomer
}
`);
        assert.equal(hasErrors(loaded.diagnostics), true);
        assert.ok(
            loaded.diagnostics.some((d) =>
                d.message.includes('Duplicate operation GET /bookings/{id}')
            )
        );
    });

    it('rejects a missing maps clause', async () => {
        const loaded = await loadApi(`
import todo
GET "/todos/all" {
  params { query categoryId }
}
`);
        assert.equal(hasErrors(loaded.diagnostics), true);
        assert.ok(
            loaded.diagnostics.some((d) => d.message.includes('Operation must declare maps.'))
        );
    });

    it('rejects maps onto a module that is not imported', async () => {
        const loaded = await loadApi(`
GET "/todos/all" {
  params { query categoryId }
  maps todo.getAllTodos
}
`);
        assert.equal(hasErrors(loaded.diagnostics), true);
        assert.ok(
            loaded.diagnostics.some((d) => d.message.includes("Module 'todo' is not imported."))
        );
    });
});
