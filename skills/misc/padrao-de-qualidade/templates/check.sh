#!/usr/bin/env bash
# `make check`: o determinístico num exit code só. Uma linha por check (OK / FALHA / PULADO);
# em falha, os arquivos e IDs de regra que o check apontou. Detalhe completo: `make check VERBOSE=1`
# (ou `bash scripts/check.sh --verbose`). Um check que falha não impede os outros.
#
# Estender: um check novo é UMA linha na seção "Checks" lá embaixo (`check NOME COMANDO...`).
# O PHPUnit entra sempre por `make test FILTER=...` (lock de máquina em scripts/run-suite.sh);
# este script nunca roda a suíte inteira.

set -uo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
VERBOSE=0
[[ "${1:-}" == "--verbose" || "${1:-}" == "-v" ]] && VERBOSE=1
MAX_DETAIL=5
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

FAILED=0
SUMMARY=()

# Linhas de detalhe de uma falha: caminho de arquivo (`algo.php`, `algo.md`, `algo.mjs`), ID de
# regra (`ADR-0007`, `C-2026-...`, `#123`) ou o marcador de falha do runner.
detalhe() {
  { # linhas com ID de regra (CMD-02 ...) primeiro: são o que o autor precisa ler
    grep -E '^[[:space:]]*[A-Z]{2,4}-[0-9]{2} ' "$1"
    grep -E '(\.(php|md|mjs|sh)\b|FAIL|FAILED|^FALHA |⨯|✘|ADR-[0-9]+|C-[0-9]{4}-)' "$1"
  } | sed 's/^[[:space:]]*//' | awk '!seen[$0]++'
}

report() { # nome status arquivo-de-saida
  local nome="$1" status="$2" out="$3"
  case "$status" in
    OK)
      SUMMARY+=("OK      $nome")
      # Linhas `NOTA ...` do check aparecem mesmo em OK (ex.: quantos advisories ficaram no baseline).
      while IFS= read -r l; do SUMMARY+=("        $l"); done < <(grep '^NOTA ' "$out")
      ;;
    *)
      FAILED=1
      SUMMARY+=("FALHA   $nome")
      if [[ $VERBOSE -eq 1 ]]; then
        sed 's/^/        | /' "$out"
      else
        local linhas total
        mapfile -t linhas < <(detalhe "$out")
        total=${#linhas[@]}
        if [[ $total -eq 0 ]]; then
          mapfile -t linhas < <(grep -v '^[[:space:]]*$' "$out" | tail -n "$MAX_DETAIL")
          total=${#linhas[@]}
          SUMMARY+=("        (sem arquivo/regra identificável; últimas linhas, --verbose para tudo)")
        fi
        local i
        for ((i = 0; i < total && i < MAX_DETAIL; i++)); do SUMMARY+=("        ${linhas[i]}"); done
        [[ $total -gt $MAX_DETAIL ]] && SUMMARY+=("        ... mais $((total - MAX_DETAIL)) itens omitidos (make check VERBOSE=1)")
      fi
      ;;
  esac
}

# check NOME COMANDO...  -> OK se exit 0.
check() {
  local nome="$1"; shift
  local out="$TMP/$nome.out"
  "$@" >"$out" 2>&1 && report "$nome" OK "$out" || report "$nome" FALHA "$out"
}

# --- Checks (um por linha) -------------------------------------------------------------------
# ADAPTE: troque pelos checks da stack (STACKS.md). Exemplos:
#   check lint       npx prettier --check .
#   check tipos      npx tsc --noEmit
#   check marcacao   npx html-validate "**/*.html"
#   check segredo    bash "$ROOT/scripts/varredura-segredo.sh"
check exemplo true
# ---------------------------------------------------------------------------------------------

printf '%s\n' "${SUMMARY[@]}"
if [[ $FAILED -eq 0 ]]; then echo "check: OK"; else echo "check: FALHA"; fi
exit $FAILED
