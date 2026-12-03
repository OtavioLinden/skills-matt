// PreToolUse hook (Bash): barra `gh pr create` sem revisao pre-PR valida para o HEAD.
// O autor revisa a propria branch antes de abrir a PR (checagem unica + lentes sobre o intervalo de
// commits) e carimba o HEAD com `node .claude/scripts/carimbar-revisao.mjs`.
//
// O carimbo mora em `$(git rev-parse --absolute-git-dir)/pre-pr-review.json`: fora da arvore de
// trabalho (nunca vai para o git) e POR WORKTREE.
//
// Casos: passa com carimbo do HEAD e check verde; recusa sem carimbo; recusa se mudou codigo depois
// do carimbo; passa se depois so mudou documentacao; passa em diff so de documentacao; recusa com
// check vermelho; passa em outro repositorio; erro interno PASSA e avisa em stderr (hook que derruba
// o gh por bug proprio seria pior que hook ausente). Cada caso tem de estar no teste dos hooks.
//
// Limites conhecidos: usa o cwd do payload (um `cd outro-repo && gh pr create` e avaliado no cwd
// da sessao).
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const REPO = 'owner/repo'; // ADAPTE: owner/repo deste projeto, em minusculas
const BASE_PADRAO = 'main'; // ADAPTE: a branch base quando `--base` nao vem no comando

// ADAPTE: o que conta como "so documentacao" neste projeto. Diff so disso passa sem carimbo.
const DOC_PATH = /^(docs\/|\.claude\/|README|CONTEXT\.md|PRODUCT\.md|DESIGN\.md|CLAUDE\.md$)|\.md$/;

// Segmentos fora de aspas (mesmo corte de block-suite-bypass.mjs): `git commit -m "gh pr create"`
// e `echo gh pr create` nao sao execucao.
function segmentos(texto) {
  const partes = [];
  let atual = '';
  let aspa = null;
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (c === '\\' && aspa !== "'") {
      atual += c + (texto[i + 1] ?? '');
      i++;
    } else if (aspa) {
      if (c === aspa) aspa = null;
      atual += c;
    } else if (c === '"' || c === "'") {
      aspa = c;
      atual += c;
    } else if (c === ';' || c === '\n' || c === '|' || c === '&') {
      partes.push(atual);
      atual = '';
    } else {
      atual += c;
    }
  }
  partes.push(atual);
  return partes;
}

const GH_PR_CREATE = /^\s*(?:\w+=(?:\$\([^)]*\)|"[^"]*"|'[^']*'|\S*)\s+)*gh\s+pr\s+create\b/;

function recusa(reason) {
  console.log(JSON.stringify({ decision: 'block', reason }));
  process.exit(0);
}

function git(cwd, args) {
  return execFileSync('git', ['-c', 'core.quotepath=false', ...args], {
    cwd,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
    maxBuffer: 64 * 1024 * 1024,
  }).trim();
}

function principal() {
  const input = JSON.parse(readFileSync(0, 'utf8'));
  if (input.tool_name !== 'Bash') return;

  let s = String(input.tool_input?.command ?? '');
  s = s.replace(/<<-?['"]?(\w+)['"]?[^\n]*\n[\s\S]*?\n\1\b/g, '');
  const seg = segmentos(s).find((x) => GH_PR_CREATE.test(x));
  if (!seg) return;

  // Outro repositorio: -R/--repo explicito, ou origin do cwd que nao e o nosso.
  const flagRepo = seg.match(/(?:^|\s)(?:-R|--repo)(?:\s+|=)["']?([\w.-]+\/[\w.-]+)/)?.[1];
  if (flagRepo && flagRepo.toLowerCase() !== REPO) return;

  const cwd = input.cwd || process.env.CLAUDE_PROJECT_DIR || process.cwd();
  if (!flagRepo) {
    let origin = '';
    try {
      origin = git(cwd, ['remote', 'get-url', 'origin']);
    } catch {
      return; // sem git ou sem origin: nao e este repositorio
    }
    if (!origin.toLowerCase().includes(REPO)) return;
  }

  const head = git(cwd, ['rev-parse', 'HEAD']);
  const base = seg.match(/(?:^|\s)(?:--base|-B)(?:\s+|=)["']?([^\s"']+)/)?.[1] ?? BASE_PADRAO;
  let baseRef;
  for (const ref of [`origin/${base}`, base]) {
    try {
      git(cwd, ['rev-parse', '--verify', '--quiet', `${ref}^{commit}`]);
      baseRef = ref;
      break;
    } catch {}
  }
  if (!baseRef) throw new Error(`base '${base}' nao encontrada (nem origin/${base})`);

  const arquivos = (de, ate) =>
    git(cwd, ['diff', '--name-only', '--no-renames', de, ate]).split('\n').filter(Boolean);

  // Diff so de documentacao (tier 0): nao ha o que revisar com lente.
  const naBranch = arquivos(git(cwd, ['merge-base', baseRef, head]), head);
  if (naBranch.every((f) => DOC_PATH.test(f))) return;

  const dica = 'Rode a revisao pre-PR: a checagem unica, as lentes sobre o intervalo da branch, corrija, revise o delta, e entao `node .claude/scripts/carimbar-revisao.mjs`.';

  const arquivoCarimbo = join(git(cwd, ['rev-parse', '--absolute-git-dir']), 'pre-pr-review.json');
  if (!existsSync(arquivoCarimbo)) {
    recusa(`Bloqueado: \`gh pr create\` sem revisao pre-PR. Esta worktree nao tem carimbo para o HEAD ${head.slice(0, 8)}, e o diff tem codigo (${naBranch.filter((f) => !DOC_PATH.test(f)).length} arquivo(s) fora de docs). ${dica}`);
  }
  const carimbo = JSON.parse(readFileSync(arquivoCarimbo, 'utf8'));
  if (typeof carimbo.head !== 'string' || typeof carimbo.check?.ok !== 'boolean') {
    throw new Error('carimbo malformado (esperado {head, check: {ok}})');
  }

  if (carimbo.head !== head) {
    let ancestral = true;
    try {
      git(cwd, ['merge-base', '--is-ancestor', carimbo.head, head]);
    } catch {
      ancestral = false;
    }
    if (!ancestral) {
      recusa(`Bloqueado: o carimbo (${carimbo.head.slice(0, 8)}) nao e ancestral do HEAD ${head.slice(0, 8)} (rebase, amend ou outra branch). A revisao nao cobre este historico. ${dica}`);
    }
    const codigo = arquivos(carimbo.head, head).filter((f) => !DOC_PATH.test(f));
    if (codigo.length > 0) {
      recusa(`Bloqueado: depois do carimbo (${carimbo.head.slice(0, 8)}) mudou codigo: ${codigo.slice(0, 5).join(', ')}${codigo.length > 5 ? ` e mais ${codigo.length - 5}` : ''}. Revise o delta (\`--branch ${carimbo.head.slice(0, 8)} HEAD\`), rode o check e carimbe de novo com \`node .claude/scripts/carimbar-revisao.mjs\`.`);
    }
  }

  if (!carimbo.check.ok) {
    const falhas = Array.isArray(carimbo.check.falhas) ? carimbo.check.falhas : [];
    recusa(`Bloqueado: o check do carimbo (${carimbo.head.slice(0, 8)}) esta vermelho.${falhas.length ? `\n${falhas.join('\n')}` : ''}\nCorrija a violacao (o ID da regra aponta o arquivo em docs/padrao/), commite e carimbe de novo com \`node .claude/scripts/carimbar-revisao.mjs\`.`);
  }
}

try {
  principal();
} catch (e) {
  console.error(`guard-pre-pr-review: erro interno, deixando passar: ${e.message}`);
}
process.exit(0);
