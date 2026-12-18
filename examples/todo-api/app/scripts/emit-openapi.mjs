import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { stringify } from 'yaml';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const appRoot = path.resolve(__dirname, '..');
const contractUrl = pathToFileURL(
    path.join(appRoot, 'out/adapters/http/productContract.js')
).href;
const outFile = path.resolve(appRoot, '../mcp/openapi/todo.openapi.yaml');

const {
    OPENAPI_COMPONENTS,
    OPENAPI_INFO,
    OPENAPI_SERVERS,
    PRODUCT_OPERATIONS
} = await import(contractUrl);

const paths = {};
for (const op of PRODUCT_OPERATIONS) {
    if (!op.path.startsWith('/api/')) {
        throw new Error(`Product path must start with /api/: ${op.path}`);
    }
    const rel = op.path.slice('/api'.length);
    const method = op.method.toLowerCase();
    const operation = {
        operationId: op.operationId,
        summary: op.summary,
        description: op.description
    };
    if (op.security === 'bearer') {
        operation.security = [{ bearerAuth: [] }];
    }
    if (op.parameters) {
        operation.parameters = op.parameters;
    }
    if (op.requestBody) {
        operation.requestBody = op.requestBody;
    }
    operation.responses = op.responses;
    paths[rel] ??= {};
    paths[rel][method] = operation;
}

const doc = {
    openapi: '3.0.3',
    info: OPENAPI_INFO,
    servers: OPENAPI_SERVERS,
    paths,
    components: OPENAPI_COMPONENTS
};

const yamlText = stringify(doc, {
    lineWidth: 0,
    defaultStringType: 'PLAIN',
    defaultKeyType: 'PLAIN',
    aliasDuplicateObjects: false
});

await mkdir(path.dirname(outFile), { recursive: true });
await writeFile(outFile, yamlText.endsWith('\n') ? yamlText : `${yamlText}\n`, 'utf8');
console.log(`Wrote ${path.relative(appRoot, outFile)}`);
