// Nothing in this file is specific to one repository, so that other grammar repositories can use it unchanged.
// The file `grammars.json` names this repository's grammar for each sample file extension.

// cspell:ignore onig

import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describeFor, test, testFor } from '@streetsidesoftware/test-each';
import oniguruma from 'vscode-oniguruma';
import type { IGrammar, IToken } from 'vscode-textmate';
import textmate from 'vscode-textmate';

import grammarFiles from './grammars.json' with { type: 'json' };

const root = fileURLToPath(new URL('..', import.meta.url));
const samplesDir = join(root, 'samples');
const samples = readdirSync(samplesDir, { recursive: true, encoding: 'utf8' }).sort();

await oniguruma.loadWASM(readFileSync(fileURLToPath(import.meta.resolve('vscode-oniguruma/release/onig.wasm'))));

const grammars = Object.entries(grammarFiles).map(([extension, grammarFile]) => ({ extension, grammarFile }));

describeFor(grammars)('$grammarFile', async ({ extension, grammarFile }) => {
    const grammar = await loadGrammar(join(root, grammarFile));
    const grammarSamples = samples.filter((sample) => extname(sample) === extension);

    test('has samples', () => {
        assert.notEqual(grammarSamples.length, 0);
    });

    testFor(grammarSamples)('$0', (sample, t) => {
        const samplePath = join(samplesDir, sample);
        const annotated = annotateScopes(grammar, readFileSync(samplePath, 'utf8'));
        t.assert.fileSnapshot(annotated, `${samplePath}.snap`, { serializers: [String] });
    });
});

async function loadGrammar(path: string): Promise<IGrammar> {
    const rawGrammar = textmate.parseRawGrammar(readFileSync(path, 'utf8'), path);
    const registry = new textmate.Registry({
        onigLib: Promise.resolve(oniguruma),
        loadGrammar: async (scopeName) => (scopeName === rawGrammar.scopeName ? rawGrammar : null),
    });
    const grammar = await registry.loadGrammar(rawGrammar.scopeName);
    assert(grammar);
    return grammar;
}

/**
 * Show the scopes of each piece of text on the lines below it.
 *
 * The grammar's own scope is left out, so text without a marker has no highlighting.
 */
function annotateScopes(grammar: IGrammar, text: string): string {
    const annotated: string[] = [];
    let ruleStack = textmate.INITIAL;
    for (const line of text.replace(/\r?\n$/, '').split(/\r?\n/)) {
        const result = grammar.tokenizeLine(line, ruleStack);
        ruleStack = result.ruleStack;
        annotated.push(`>${line}`);
        for (const token of result.tokens) {
            const marker = scopeMarker(line, token);
            if (marker) annotated.push(marker);
        }
    }
    return annotated.join('\n') + '\n';
}

function scopeMarker(line: string, token: IToken): string | undefined {
    const scopes = token.scopes.slice(1).join(' ');
    const tokenText = line.slice(token.startIndex, token.endIndex);
    if (!scopes || !tokenText) return undefined;
    // Tabs are kept, so that the marker lines up with the text above it.
    const indent = line.slice(0, token.startIndex).replace(/[^\t]/g, ' ');
    return `#${indent}${tokenText.replace(/[^\t]/g, '^')} ${scopes}`;
}
