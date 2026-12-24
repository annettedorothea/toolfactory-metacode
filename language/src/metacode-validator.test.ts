import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { EmptyFileSystem } from 'langium';
import { validationHelper } from 'langium/test';
import { DiagnosticSeverity, type Diagnostic } from 'vscode-languageserver-types';
import { createMetacodeServices } from './metacode-module.js';

const services = createMetacodeServices(EmptyFileSystem).Metacode;
const validate = validationHelper(services);

function errorMessages(diagnostics: Diagnostic[]): string[] {
    return diagnostics
        .filter((d) => d.severity === DiagnosticSeverity.Error)
        .map((d) => (typeof d.message === 'string' ? d.message : d.message.value));
}

describe('return bag', () => {
    it('accepts a command return that selects an effect bag field', async () => {
        const { diagnostics, dispose } = await validate(`
module m
type Item {
  itemId: String
}
effects {
  add(itemId: String): Item
}
command create(itemId: String): { item: Item } {
  on success {
    add item: Item
  }
  on skipped {
  }
}
`);
        try {
            assert.deepEqual(errorMessages(diagnostics), []);
        } finally {
            await dispose();
        }
    });

    it('accepts a selection of bag fields', async () => {
        const { diagnostics, dispose } = await validate(`
module m
type Item {
  itemId: String
}
effects {
  add(itemId: String): Item
  notify(itemId: String): String
}
command create(itemId: String): { item: Item message: String } {
  on success {
    add item: Item
    notify message: String
  }
}
`);
        try {
            assert.deepEqual(errorMessages(diagnostics), []);
        } finally {
            await dispose();
        }
    });

    it('rejects a scalar command return', async () => {
        const { diagnostics, dispose } = await validate(`
module m
type Item {
  itemId: String
}
effects {
  add(itemId: String): Item
}
command create(itemId: String): Item {
  on success {
    add item: Item
  }
}
`);
        try {
            assert.ok(
                errorMessages(diagnostics).some((m) =>
                    m.includes('selection of top-level bag fields')
                )
            );
        } finally {
            await dispose();
        }
    });

    it('rejects a return prop that is not in the bag', async () => {
        const { diagnostics, dispose } = await validate(`
module m
effects {
  add(itemId: String): String
}
command create(itemId: String): { missing: String } {
  on success {
    add result: String
  }
}
`);
        try {
            assert.ok(
                errorMessages(diagnostics).some(
                    (m) => m.includes("'missing'") && m.includes('not a top-level bag field')
                )
            );
        } finally {
            await dispose();
        }
    });
});

describe('reserved bag fields', () => {
    it('rejects pin id', async () => {
        const { diagnostics, dispose } = await validate(`
module m
command op() {
  pin id: Uuid
  on success {
  }
}
`);
        try {
            assert.ok(
                errorMessages(diagnostics).some((m) => m.includes("'id'") && m.includes('reserved'))
            );
        } finally {
            await dispose();
        }
    });

    it('rejects pin timestamp', async () => {
        const { diagnostics, dispose } = await validate(`
module m
command op() {
  pin timestamp: DateTime
  on success {
  }
}
`);
        try {
            assert.ok(
                errorMessages(diagnostics).some(
                    (m) => m.includes("'timestamp'") && m.includes('reserved')
                )
            );
        } finally {
            await dispose();
        }
    });

    it('rejects parameter id', async () => {
        const { diagnostics, dispose } = await validate(`
module m
command op(id: String) {
  on success {
  }
}
`);
        try {
            assert.ok(
                errorMessages(diagnostics).some((m) => m.includes("'id'") && m.includes('reserved'))
            );
        } finally {
            await dispose();
        }
    });

    it('rejects assign timestamp', async () => {
        const { diagnostics, dispose } = await validate(`
module m
command op() {
  timestamp: DateTime = compute
  on success {
  }
}
`);
        try {
            assert.ok(
                errorMessages(diagnostics).some(
                    (m) => m.includes("'timestamp'") && m.includes('reserved')
                )
            );
        } finally {
            await dispose();
        }
    });

    it('allows auto id for effect parameters without declaring pin id', async () => {
        const { diagnostics, dispose } = await validate(`
module m
effects {
  e(id: String, timestamp: DateTime)
}
command op() {
  on success {
    e
  }
}
`);
        try {
            assert.deepEqual(errorMessages(diagnostics), []);
        } finally {
            await dispose();
        }
    });

    it('allows type field named id', async () => {
        const { diagnostics, dispose } = await validate(`
module m
type Item {
  id: String
}
command op() {
  on success {
  }
}
`);
        try {
            assert.deepEqual(errorMessages(diagnostics), []);
        } finally {
            await dispose();
        }
    });

    it('rejects parameter deps', async () => {
        const { diagnostics, dispose } = await validate(`
module m
command op(deps: String) {
  on success {
  }
}
`);
        try {
            assert.ok(
                errorMessages(diagnostics).some(
                    (m) => m.includes("'deps'") && m.includes('reserved')
                )
            );
        } finally {
            await dispose();
        }
    });

    it('rejects reserved module name', async () => {
        const { diagnostics, dispose } = await validate(`
module generated
command op() {
  on success {
  }
}
`);
        try {
            assert.ok(
                errorMessages(diagnostics).some(
                    (m) => m.includes("'generated'") && m.includes('reserved')
                )
            );
        } finally {
            await dispose();
        }
    });
});

describe('type body uniqueness', () => {
    it('rejects duplicate inline fields', async () => {
        const { diagnostics, dispose } = await validate(`
module m
command op(a: { z: String z: Integer }) {
  on success {
  }
}
`);
        try {
            assert.ok(
                errorMessages(diagnostics).some((m) => m.includes("Duplicate type field 'z'"))
            );
        } finally {
            await dispose();
        }
    });
});

describe('call', () => {
    it('accepts call when target params are on the bag', async () => {
        const { diagnostics, dispose } = await validate(`
module m
command createCategory(categoryId: String) {
  on success {
  }
}
command loadTodos(categoryId: String) {
  on success {
  }
}
command bootstrap(categoryId: String) {
  on success {
    call [createCategory, loadTodos]
  }
}
`);
        try {
            assert.deepEqual(errorMessages(diagnostics), []);
        } finally {
            await dispose();
        }
    });

    it('rejects calling itself', async () => {
        const { diagnostics, dispose } = await validate(`
module m
command loop(categoryId: String) {
  on success {
    call [loop]
  }
}
`);
        try {
            assert.ok(errorMessages(diagnostics).some((m) => m.includes('cannot call itself')));
        } finally {
            await dispose();
        }
    });

    it('rejects call when a target param is missing from the bag', async () => {
        const { diagnostics, dispose } = await validate(`
module m
command createCategory(categoryId: String) {
  on success {
  }
}
command bootstrap() {
  on success {
    call [createCategory]
  }
}
`);
        try {
            assert.ok(
                errorMessages(diagnostics).some((m) => m.includes("needs bag field 'categoryId'"))
            );
        } finally {
            await dispose();
        }
    });

    it('rejects a call cycle', async () => {
        const { diagnostics, dispose } = await validate(`
module m
command a(x: String) {
  on success {
    call [b]
  }
}
command b(x: String) {
  on success {
    call [a]
  }
}
`);
        try {
            assert.ok(errorMessages(diagnostics).some((m) => m.includes('Call cycle')));
        } finally {
            await dispose();
        }
    });

    it('rejects call when bag field type mismatches', async () => {
        const { diagnostics, dispose } = await validate(`
module m
command follow(n: Integer) {
  on success {
  }
}
command start(n: String) {
  on success {
    call [follow]
  }
}
`);
        try {
            assert.ok(
                errorMessages(diagnostics).some(
                    (m) => m.includes('expects Integer') && m.includes('bag has String')
                )
            );
        } finally {
            await dispose();
        }
    });

    it('accepts call when required param comes from an assign field', async () => {
        const { diagnostics, dispose } = await validate(`
module m
command follow(n: Integer) {
  on success {
  }
}
command start() {
  n: Integer = compute
  on success {
    call [follow]
  }
}
`);
        try {
            assert.deepEqual(errorMessages(diagnostics), []);
        } finally {
            await dispose();
        }
    });
});

describe('catch', () => {
    it('accepts catch calling a command whose params come from catch bag fields', async () => {
        const { diagnostics, dispose } = await validate(`
module m
command showError(error: CatchError) {
  on success {
  }
}
command start() {
  on success {
  }
  catch {
    call [showError]
  }
}
`);
        try {
            assert.deepEqual(errorMessages(diagnostics), []);
        } finally {
            await dispose();
        }
    });

    it('rejects call of showError without catch bag fields', async () => {
        const { diagnostics, dispose } = await validate(`
module m
command showError(error: CatchError) {
  on success {
  }
}
command start() {
  on success {
    call [showError]
  }
}
`);
        try {
            assert.ok(
                errorMessages(diagnostics).some((m) => m.includes("needs bag field 'error'"))
            );
        } finally {
            await dispose();
        }
    });

    it('rejects catch when error already has a different type', async () => {
        const { diagnostics, dispose } = await validate(`
module m
command start() {
  error: String = "x"
  on success {
  }
  catch {
  }
}
`);
        try {
            assert.ok(
                errorMessages(diagnostics).some((m) =>
                    m.includes("Catch bag field 'error' expects CatchError")
                )
            );
        } finally {
            await dispose();
        }
    });

    it('rejects declaring type CatchError', async () => {
        const { diagnostics, dispose } = await validate(`
module m
type CatchError {
  message: String
}
`);
        try {
            assert.ok(
                errorMessages(diagnostics).some((m) =>
                    m.includes("Type name 'CatchError' is reserved")
                )
            );
        } finally {
            await dispose();
        }
    });

    it('rejects a call cycle through catch', async () => {
        const { diagnostics, dispose } = await validate(`
module m
command a() {
  on success {
    call [b]
  }
}
command b() {
  on success {
  }
  catch {
    call [a]
  }
}
`);
        try {
            assert.ok(errorMessages(diagnostics).some((m) => m.includes('Call cycle')));
        } finally {
            await dispose();
        }
    });
});

describe('Any primitive', () => {
    it('accepts Any in gateway, query param, set, and return', async () => {
        const { diagnostics, dispose } = await validate(`
module sample
version v1
gateways {
  echo(value: Any): Any
}
query passThrough(input: Any): { output: Any } {
  output: Any = compute
}
`);
        try {
            assert.deepEqual(errorMessages(diagnostics), []);
        } finally {
            await dispose();
        }
    });
});
