---
name: padrao-de-qualidade
description: Monta num projeto o padrão de qualidade dos agentes (regra com ID e verificação, checagem única, revisão antes da PR), dimensionado pela stack e pelo tamanho, e entrega o spec da construção.
disable-model-invocation: true
---

# Padrão de qualidade

Um **padrão de qualidade** é o conjunto de **regras** que o código de um projeto cumpre, cada uma com ID e com uma **verificação** que consegue reprová-la. Regra sem verificação não entra.

O que viaja de um projeto para outro é o formato e o esqueleto. As regras nascem da **evidência** de cada projeto: o que já quebrou nele. Regra importada de outro repositório, ou de guideline genérica, contradiz decisões que este projeto já tomou.

Esta skill termina num desenho aprovado. A construção é dos comandos que o usuário digita.

## 1. Medir o projeto

Leia de arquivo ou comando, nunca de lembrança:

- stack e versão de cada peça (manifesto de dependências e lockfile);
- tamanho: arquivos de código, arquivos de teste, autores no último trimestre (`git shortlog`);
- o que já checa alguma coisa: lint, tipos, testes, CI, hooks de git, `.claude/` (rules, skills, hooks, agentes), `CLAUDE.md` ou `AGENTS.md`;
- como o trabalho chega ao ar: PR, push direto ou script de deploy, quem revisa, se o merge publica. Esse é o **portão**: a checagem se pendura nele.

Projeto sem `CLAUDE.md`, ou app com framework sem `docs/codebase/`: chame a Skill tool com `codebase-standard` antes de seguir. O padrão pendura as regras e o parágrafo do tier nesse índice. Volte a este passo quando o relatório dela listar os arquivos criados, e registre-os na tabela.

Pronto quando cada item acima tem um valor com a origem ao lado, numa tabela que vai para o relatório.

## 2. Escolher o tier

| Tier | Projeto | O que recebe |
|---|---|---|
| **ENXUTO** | site estático, script, landing: sem suíte de teste, um autor | checagem única, até dez regras num arquivo, parágrafo no `CLAUDE.md` |
| **PADRÃO** | app com framework e testes | o ENXUTO, mais regras por área, rule por path, skill de procedimento nas áreas de risco, testes de arquitetura, seções novas no spec |
| **COMPLETO** | app em produção com agentes abrindo PR, ou que guarda dinheiro ou dado de terceiro | o PADRÃO, mais lentes de revisão, carimbo e hook antes da PR, backtest |

O tier segue o portão, não só o risco: sem PR não existe carimbo nem hook de PR, por mais dinheiro que o projeto mova. Projeto entre dois tiers: uma pergunta ao usuário, com a sua recomendação. Camada acima do tier é custo de manutenção sem evidência que a pague.

## 3. Colher a evidência

Fontes, da mais forte para a mais fraca: auditoria ou review externo, issues de bug, doc de riscos do projeto, commits `fix` e `revert` do histórico, incidente que o usuário contar.

Conte antes de dimensionar. Depois monte uma linha por item: o que quebrou, a etapa do fluxo que devia ter pego (desenho, escrita, teste, revisão, checagem), e o mecanismo que pegaria. Agrupe por **área** (o tipo de arquivo ou de operação onde o defeito mora), não por severidade.

Número que vai para a proposta sai de um protótipo do próprio check (o mesmo parser, a mesma regra), rodado no projeto inteiro. Contagem de script descartável erra, e o usuário decide em cima dela.

Pronto quando todo item está em exatamente uma linha e nenhuma área proposta existe sem item que a sustente.

Projeto sem histórico: o padrão começa só pelas ferramentas determinísticas da stack e pelas regras que o usuário ditar. Diga isso na proposta.

## 4. Separar decisão de regra

Item da evidência que é escolha entre alternativas viáveis (estrutura de pastas, idioma do código, onde mora a autorização) vira pergunta ao usuário, com recomendação. A regra daquela área só é escrita depois da decisão registrada, em ADR quando o projeto usa. O que a decisão deixar em aberto fica como pendência nomeada, e quem implementa não decide.

Toda pergunta de decisão leva um exemplo do próprio projeto (print, trecho, página). O mesmo vale quando um check acusa algo que a regra escrita não deixa claro: mostre o caso e pergunte.

## 5. Desenhar o kit

Leia, nesta ordem, só o que o tier pede:

- [`REGRA.md`](REGRA.md): formato da regra, lista de exceções, inventário. Todo tier.
- [`CAMADAS.md`](CAMADAS.md): onde cada peça mora e quando carrega, e a ordem de construção. Todo tier.
- [`STACKS.md`](STACKS.md): as ferramentas da checagem, só a seção da stack medida no passo 1. Todo tier.
- [`REVISAO.md`](REVISAO.md): lentes, carimbo, hook e backtest. Só COMPLETO.

A proposta é uma tabela: camada, o que entra, onde mora no projeto, como se prova. Mais três listas: áreas com seus prefixos de ID, o que ficou de fora com o motivo, decisões pendentes do passo 4.

## 6. Aprovar

Mostre a proposta e peça uma aprovação. O usuário pode cortar área, trocar tier e vetar check. Na mesma pergunta: no portão, a checagem **barra** ou só **avisa**?

## 7. Entregar

- **ENXUTO:** construa direto, na ordem de `CAMADAS.md`. Prove a checagem por mutação: introduza uma violação, cole a saída vermelha, reverta, cole a verde.
- **PADRÃO e COMPLETO:** chame a Skill tool com `to-spec`. O spec leva as decisões aprovadas, os seams de prova de `CAMADAS.md` e a ordem de construção. Feche dizendo ao usuário para digitar `/to-tickets` e depois `/implement-spec`.

Nos dois casos:

- construa em worktree própria e, ao levar para a base, deixe como estava o que outra sessão tem sem commit. Antes de publicar a partir do checkout principal, confirme que os arquivos tocados estão no disco byte a byte como no git: fim de linha e bit de execução mudam no caminho;
- antes de entregar, rode cada check no projeto inteiro uma vez e feche a lista de exceções dele. Custo de check se mede rodando em algumas páginas ou arquivos, nunca se estima por um só.

A correção do código antigo que viola as regras é outra rodada, depois do kit na base: em lotes por regra, cada correção tirando o seu item da lista de exceções. A exceção é a categoria que o usuário decide na hora e cabe num commit: ela sai junto.
