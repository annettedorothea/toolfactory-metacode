import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { EmptyFileSystem } from 'langium';
import { validationHelper } from 'langium/test';
import { DiagnosticSeverity, type Diagnostic } from 'vscode-languageserver-types';
import { createCanonServices } from './canon-module.js';

const services = createCanonServices(EmptyFileSystem).Canon;
const validate = validationHelper(services);

function errorMessages(diagnostics: Diagnostic[]): string[] {
    return diagnostics
        .filter((d) => d.severity === DiagnosticSeverity.Error)
        .map((d) => (typeof d.message === 'string' ? d.message : d.message.value));
}

describe('return bag', () => {
    it('accepts an operation return that is one effect return', async () => {
        const { diagnostics, dispose } = await validate(`
module m
type Item {
  itemId: String
}
effects {
  add(itemId: String): Item
}
operation create(itemId: String): Item {
  choose {
    outcome success {
      effects { add }
    }
    outcome skipped {
    }
  }
}
`);
        try {
            assert.deepEqual(errorMessages(diagnostics), []);
        } finally {
            await dispose();
        }
    });

    it('accepts a selection of effect returns', async () => {
        const { diagnostics, dispose } = await validate(`
module m
type Item {
  itemId: String
}
effects {
  add(itemId: String): Item
  notify(itemId: String): String
}
operation create(itemId: String): { add: Item notify: String } {
  choose {
    outcome success {
      effects { add, notify }
    }
  }
}
`);
        try {
            assert.deepEqual(errorMessages(diagnostics), []);
        } finally {
            await dispose();
        }
    });

    it('rejects a return prop that no outcome calls', async () => {
        const { diagnostics, dispose } = await validate(`
module m
effects {
  add(itemId: String): String
}
operation create(itemId: String): { missing: String } {
  choose {
    outcome success {
      effects { add }
    }
  }
}
`);
        try {
            assert.ok(
                errorMessages(diagnostics).some(
                    (m) => m.includes("'missing'") && m.includes('not an effect return')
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
operation op() {
  init {
    pin id: Uuid
  }
  choose {
    outcome success {
    }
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
operation op() {
  init {
    pin timestamp: DateTime
  }
  choose {
    outcome success {
    }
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
operation op(id: String) {
  choose {
    outcome success {
    }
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

    it('rejects set timestamp', async () => {
        const { diagnostics, dispose } = await validate(`
module m
operation op() {
  choose {
    set timestamp: DateTime
    outcome success {
    }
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
operation op() {
  choose {
    outcome success {
      effects { e }
    }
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
operation op() {
  choose {
    outcome success {
    }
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
