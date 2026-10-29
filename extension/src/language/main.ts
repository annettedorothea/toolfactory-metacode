import { startLanguageServer } from 'langium/lsp';
import { NodeFileSystem } from 'langium/node';
import { createConnection, ProposedFeatures } from 'vscode-languageserver/node';
import { createCanonServices, registerGenerateOnValidate } from 'canon-language';

const connection = createConnection(ProposedFeatures.all);
const { shared } = createCanonServices({ connection, ...NodeFileSystem });
registerGenerateOnValidate(shared);
startLanguageServer(shared);
