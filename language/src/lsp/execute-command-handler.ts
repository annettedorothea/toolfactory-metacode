import {
    AbstractExecuteCommandHandler,
    type ExecuteCommandAcceptor,
    type LangiumSharedServices
} from 'langium/lsp';
import { generateProjectIfValid, type GenerateProjectOutcome } from './generate-on-validate.js';

export const METACODE_GENERATE_COMMAND = '_metacode.generate';

export type MetacodeGenerateCommandResult = {
    outcomes: GenerateProjectOutcome[];
};

export class MetacodeExecuteCommandHandler extends AbstractExecuteCommandHandler {
    constructor(private readonly shared: LangiumSharedServices) {
        super();
    }

    registerCommands(acceptor: ExecuteCommandAcceptor): void {
        acceptor(METACODE_GENERATE_COMMAND, async (args) => {
            const projectRoots = parseProjectRoots(args);
            const outcomes: GenerateProjectOutcome[] = [];
            for (const projectRoot of projectRoots) {
                outcomes.push(await generateProjectIfValid(projectRoot, this.shared));
            }
            const result: MetacodeGenerateCommandResult = { outcomes };
            return result;
        });
    }
}

function parseProjectRoots(args: unknown[]): string[] {
    const first = args[0];
    if (!Array.isArray(first)) {
        return [];
    }
    return first.filter((entry): entry is string => typeof entry === 'string' && entry.length > 0);
}
