# As camadas

Cada peça entra pelo gatilho mais barato que ainda a entrega na hora certa. O que carrega sempre custa em toda sessão; o que nunca carrega não existe.

| Camada | Carrega quando | Leva | Tier |
|---|---|---|---|
| Parágrafo no `CLAUDE.md` | toda sessão | onde o padrão mora e o comando da checagem. Nenhuma regra. | todos |
| Rule por path (`.claude/rules/*.md`) | o agente lê ou escreve arquivo que casa o glob | uma linha por regra com ID, o link para o doc, o nome da skill. 5 a 15 linhas. | PADRÃO |
| Skill de procedimento | a tarefa é daquela área | o passo a passo, o molde, o critério de conclusão | PADRÃO, só área de risco |
| Doc do padrão (`docs/padrao/`) | alguém segue o link | a regra inteira nos seis campos | todos |
| Checagem única | no portão por onde o trabalho chega ao ar: antes da PR, do push ou do deploy, o que o projeto usar | o determinístico, num exit code | todos |
| Seções do spec | o desenho é escrito | Casos, Escritores concorrentes, Limites de cada campo, Referência oficial | PADRÃO |
| Lentes | antes da PR e na revisão | ver `REVISAO.md` | COMPLETO |
| Hook antes da PR | `gh pr create` | ver `REVISAO.md` | COMPLETO |

Projeto que já lista regras no arquivo sempre carregado: enquanto o portão só avisar, a regra que evita dano continua lá e ganha o ID. O texto migra para o doc do padrão quando o portão passar a barrar.

## Rule por path: o que foi medido

- O frontmatter leva só `paths:` (lista YAML de globs). Frontmatter inválido faz a rule carregar sempre.
- Criar arquivo novo com Write, sem ler nada da pasta antes, carrega a rule, mas **depois** da escrita. Ela corrige o arquivo recém-criado; não o previne. Por isso a área de risco tem skill, que se abre antes de escrever.
- Subagente de workflow não tem carregamento documentado: quem despacha injeta o texto das regras no prompt.
- Ao integrar cada área, repita a prova numa sessão real: abra um arquivo dela e confirme que a rule entrou.

## A checagem única

Um comando (`make check`, `npm run check` ou `./check.sh`), um exit code, uma linha OK ou FALHA por check, detalhe só com flag de verbose. Um check que falha não impede os outros. Check novo é uma linha. Base: [`templates/check.sh`](templates/check.sh).

Três cuidados que custaram caro:

- filtro de teste que não casa nenhum teste sai com zero: o check confere que algum teste rodou;
- a saída de falha mostra arquivo e ID de regra, não o log inteiro;
- a checagem roda só testes filtrados (documento e arquitetura), nunca a suíte inteira.

Sem CI de PR, a checagem local é a barreira, e isso se registra como risco aceito. Com CI, o mesmo comando roda nos dois lugares.

## As seções do spec

O defeito mais barato de evitar é o que o desenho já respondeu. Em projeto PADRÃO ou COMPLETO, o modelo de spec ganha quatro seções obrigatórias; a que não se aplica fica escrita "Não se aplica: motivo".

- **Casos:** tabela ator, origem do dado, ação, resultado esperado, com pelo menos uma linha de recusa.
- **Escritores concorrentes:** quem mais escreve no mesmo dado e o que acontece na corrida.
- **Limites de cada campo:** tamanho, formato, e o que acontece fora do limite.
- **Referência oficial:** a seção da doc da versão instalada para cada API de framework usada.

## Ordem de construção

1. Formato da regra, teste de documento e checagem mínima (lint e o que já existe).
2. Decisões pendentes do usuário, registradas.
3. **Tracer:** uma área ponta a ponta (regras, rule, skill, teste de arquitetura, prova por mutação). Ela deixa escrito o "como fazer uma área".
4. As outras áreas, em paralelo, copiando o tracer. A que mexe em mais arquivos compartilhados vai por último.
5. Análise estática com baseline, auditoria de dependência, varredura de segredo.
6. Lentes, depois carimbo e hook, depois backtest (COMPLETO).

O hook entra depois das lentes: antes delas, ele barraria PR sem ter o que exigir.

## Seams de prova

O spec declara como cada camada se prova: os hooks pelo teste que dispara o hook de verdade; a checagem pelo exit code, com mutação; regras e documentos pelo teste de documento e pelos testes de arquitetura; as lentes pelo backtest.
