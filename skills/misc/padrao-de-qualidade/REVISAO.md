# Revisão: lentes, carimbo, hook e backtest

Só tier COMPLETO.

## Duas alturas

- **Antes da PR, pelo autor.** Enquanto o contexto ainda está com ele: checagem única, lentes sobre o intervalo de commits da branch, correção, e carimbo.
- **Na PR, pelo revisor.** Repete as lentes só quando a PR chega sem carimbo válido, e mantém as lentes que já tinha.

## As lentes

Uma **lente** é um revisor de leitura, com uma pergunta só. Cada uma é um agente em `.claude/agents/`, sem ferramenta de escrita.

| Lente | Pergunta | Reporta |
|---|---|---|
| Qualidade | o diff desobedece uma regra escrita? | só com ID de regra existente, arquivo e linha no código novo, e o substituto. Severidade máxima média. |
| Contrato | o código bate com a decisão escrita que o cobre (ADR, doc de API)? | divergência, inclusive no que o diff não tocou mas a decisão cobre |
| Concorrência | para cada dado escrito: quem mais escreve, onde está a transação, onde está a trava? | corrida com cenário |
| Falha silenciosa | erro engolido, chamada externa sem tratamento, resultado nulo usado adiante? | o caminho em que a falha some |

A lente de qualidade é a única que aponta estrutura (camada, duplicação), e só com ID: sem regra escrita, é gosto. As outras só reportam defeito com cenário de falha concreto. Lista vazia é resultado legítimo.

Quem despacha a lente injeta no prompt o intervalo, os arquivos tocados e o texto das regras dos paths tocados.

## Carimbo e hook

O **carimbo** é um arquivo no gitdir da worktree (fora do git, um por worktree) com o HEAD revisado e o resultado da checagem. Um hook `PreToolUse` de Bash recusa `gh pr create` quando o diff tem código e não há carimbo válido.

Moldes: [`templates/carimbar-revisao.mjs`](templates/carimbar-revisao.mjs) e [`templates/guard-pre-pr-review.mjs`](templates/guard-pre-pr-review.mjs). Adapte as constantes marcadas `ADAPTE`, registre o hook no `.claude/settings.json` e escreva o teste que o dispara.

O teste do hook cobre estes casos, e os que **passam** valem tanto quanto os que barram: passa com carimbo do HEAD e checagem verde; recusa sem carimbo; recusa se mudou código depois do carimbo; passa se depois só mudou documentação; passa em diff só de documentação; recusa com checagem vermelha; recusa carimbo que não é ancestral do HEAD; passa em outro repositório; erro interno passa e avisa. Hook que derruba o `gh` por bug próprio é pior que hook ausente.

## Backtest

O texto de uma lente é hipótese até ser medido no próprio projeto.

1. Escolha da evidência de 10 a 15 defeitos cujo commit de origem é conhecido, cobrindo todas as lentes, e 2 PRs limpas.
2. Combine com o usuário, antes de rodar, o piso (quantos defeitos as lentes têm de pegar; ponto de partida: três quartos) e o teto (achados acima de baixa por PR limpa; ponto de partida: um).
3. Rode as lentes sobre cada commit de origem e sobre as PRs limpas. Tabele: defeito, lente esperada, pegou ou não, achados extras.
4. Abaixo do piso ou acima do teto: ajuste o texto da lente e rode de novo. Depois de duas rodadas de ajuste sem atingir, pare e leve a tabela ao usuário.

O backtest gasta tokens e máquina: roda uma vez no fim da construção e de novo só quando o texto de uma lente muda.
