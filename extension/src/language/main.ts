import { startLanguageServer } from 'langium/lsp';
import { NodeFileSystem } from 'langium/node';
import { createConnection, ProposedFeatures } from 'vscode-languageserver/node';
import { createMetacodeServices, registerGenerateOnValidate } from '@toolfactory.dev/metacode';

const connection = createConnection(ProposedFeatures.all);
const { shared } = createMetacodeServices({ connection, ...NodeFileSystem });
registerGenerateOnValidate(shared);
startLanguageServer(shared);
