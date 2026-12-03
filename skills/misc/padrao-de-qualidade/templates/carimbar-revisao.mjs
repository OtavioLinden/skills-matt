#!/usr/bin/env node
// Carimba o HEAD da worktree como revisado (revisao pre-PR, antes de `gh pr create`).
//
//   node .claude/scripts/carimbar-revisao.mjs [--check-cmd "make check"]
//
// Roda o `make check` (ou o comando de --check-cmd, usado pelo teste), grava
// `<gitdir da worktree>/pre-pr-review.json` com {head, at, check: {ok, falhas}} e sai com o exit
// code do check. O gitdir e por worktree e fica fora do git: o hook guard-pre-pr-review.mjs le este
// arquivo e barra `gh pr create` sem carimbo valido. Recusa carimbar com arvore suja: o carimbo
// afirma "revisei este HEAD", e mudanca nao commitada nao esta nele.
import { execFileSync, spawnSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

const i = process.argv.indexOf('--check-cmd');
const CHECK_PADRAO = 'make check'; // ADAPTE: o comando da checagem unica deste projeto
const comando = i === -1 ? CHECK_PADRAO : process.argv[i + 1];
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();

if (git('status', '--porcelain')) {
  console.error('carimbar-revisao: arvore com mudanca nao commitada. Commite (ou descarte) e carimbe de novo: o carimbo vale para o HEAD, nao para o que esta no disco.');
  process.exit(2);
}

const head = git('rev-parse', 'HEAD');
const r = spawnSync('bash', ['-c', comando], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
const saida = `${r.stdout ?? ''}${r.stderr ?? ''}`;
const ok = r.status === 0;
const linhas = ok ? [] : saida.split('\n').filter((l) => /FALHA|^\s{4,}\S/.test(l)).map((l) => l.trimEnd());
const MAX = 15;
const falhas = linhas.slice(0, MAX);
if (linhas.length > MAX) falhas.push(`... mais ${linhas.length - MAX} linha(s) omitida(s) (rode o check em modo verbose)`);

const arquivo = join(git('rev-parse', '--absolute-git-dir'), 'pre-pr-review.json');
writeFileSync(arquivo, JSON.stringify({ head, at: new Date().toISOString(), check: { ok, falhas } }, null, 2) + '\n');

console.log(`carimbo: HEAD ${head.slice(0, 8)}, check ${ok ? 'verde' : 'VERMELHO'}`);
if (!ok) console.log(falhas.join('\n'));
process.exit(ok ? 0 : 1);
