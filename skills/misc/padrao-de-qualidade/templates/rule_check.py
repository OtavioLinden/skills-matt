"""Fecha um check do padrao nos dois sentidos: violacao nova falha, excecao vencida tambem.

ADAPTE: EXC_FILE. Cada check junta as violacoes que achou e chama close():

    found = {"LP-01 pasta/pagina item": "o que esta errado", ...}   # chave: "ID lugar item"
    sys.exit(close(found, rules={"LP-01": "titulo curto da regra"}))

A lista de excecoes e um JSON {"ID lugar item": "motivo"} e so diminui: violacao nova se corrige
no codigo; item corrigido sai da lista. A saida abre cada grupo com o ID da regra, que e o que o
resumo da checagem unica mostra. Num check que roda so parte do projeto, passe em scope um
predicado que diga quais chaves estavam no alcance, para nao acusar excecao vencida do resto.
"""
import json
from pathlib import Path

EXC_FILE = Path(__file__).with_name("excecoes.json")
MAX = 5


def close(found, rules, scope=lambda key: True, verbose=False, name="check"):
    exceptions = json.loads(EXC_FILE.read_text(encoding="utf-8")) if EXC_FILE.exists() else {}
    new = {k: v for k, v in found.items() if k not in exceptions}
    stale = sorted(k for k in exceptions if k.split(" ", 1)[0] in rules and scope(k) and k not in found)
    for rule_id, title in rules.items():
        hits = sorted((k, v) for k, v in new.items() if k.startswith(rule_id + " "))
        if not hits:
            continue
        print(f"{rule_id} {title}: {len(hits)} nova(s)")
        for k, v in hits if verbose else hits[:MAX]:
            print(f"    {k.split(' ', 1)[1]} ({v})")
        if not verbose and len(hits) > MAX:
            print(f"    ... mais {len(hits) - MAX} (--verbose mostra todas)")
    for k in stale if verbose else stale[:MAX]:
        print(f'excecao vencida: "{k}" ja nao viola; tire a linha de {EXC_FILE.name}')
    if not verbose and len(stale) > MAX:
        print(f"... mais {len(stale) - MAX} excecao(oes) vencida(s) (--verbose)")
    bad = bool(new or stale)
    in_force = sum(1 for k in found if k in exceptions)
    print(f"{name}: {'FALHA' if bad else 'OK'}, {len(new)} violacao(oes) nova(s), "
          f"{len(stale)} excecao(oes) vencida(s), {in_force} excecao(oes) em vigor")
    return 1 if bad else 0
