# A regra

## Formato

Um arquivo por área em `docs/padrao/` (ENXUTO: um arquivo só), mais um README com o formato e o índice. Seis campos, todos obrigatórios:

```markdown
### CMD-01: Nome curto da regra

- **Regra:** uma frase normativa, no imperativo.
- **Por quê:** #490 (a issue ou o incidente que motivou).
- **Molde:** `caminho/do/arquivo` deste repo que faz certo, ou "ainda não existe".
- **Referência oficial:** URL da doc da versão instalada.
- **Como se verifica:** o tipo e o artefato (abaixo).
```

- **ID:** prefixo da área mais dois dígitos. Estável: regra revogada fica no arquivo, marcada, para o ID nunca apontar para outra coisa. Rule, skill, lente, teste e mensagem de falha citam o ID e nunca copiam o texto.
- **Por quê:** vem da evidência. Regra sem item de evidência é gosto.
- **Molde:** "ainda não existe" é resposta válida e fica marcada. Legado que funciona mas não deve ser imitado se marca "evitar".
- **Referência oficial:** a doc da versão que o lockfile instala. Quando a doc não cobre, o arquivo-fonte da dependência. Lembrança de API não vale.
- **Como se verifica:** um destes quatro, do mais barato ao mais caro.

| Tipo | O que é |
|---|---|
| Análise estática | o analisador de tipos ou linter da stack, num nível declarado |
| Teste de arquitetura | teste que lê o código-fonte e reprova a violação |
| Check | uma linha da checagem única (auditoria de dependência, varredura de segredo) |
| Lente | revisor que lê o diff contra o texto da regra (só COMPLETO) |

Regra sobre o que a pessoa vê ou faz se verifica no comportamento (a página renderizada, a requisição feita), não no texto do arquivo: a leitura estática só enxerga o formato que conhece. Num projeto, a varredura do `<style>` achou 10 cabeçalhos fixos e o navegador achou 14, porque 4 páginas usavam CSS externo.

Prefira sempre o tipo mais barato que alcança a regra. Regra que nenhum alcança vira decisão do usuário ou fica de fora, e a proposta diz qual ficou.

## Lista de exceções

O código antigo que viola uma regra nova entra numa **lista de exceções** dentro do teste: item e o número da issue que vai corrigi-lo. O teste falha nos dois sentidos:

- violação fora da lista: código novo fora da regra. Corrige-se o código; a lista não cresce.
- item da lista que já não viola: alguém corrigiu. Tira-se da lista; ela só diminui.

A mensagem de falha abre com o ID da regra. Em projeto sem framework de teste, o fechamento nos dois sentidos sai de [`templates/rule_check.py`](templates/rule_check.py). Para análise estática, o equivalente é o **baseline** da ferramenta: só erro novo reprova.

Cada teste de arquitetura se prova **por mutação** antes de valer: vermelho com a lista vazia (as violações reais viram a lista), verde, vermelho com uma violação nova, vermelho com um item corrigido que ficou na lista.

## Inventário

Todo item da evidência está em exatamente um de três lugares: citado no "por quê" de uma regra, em "sem regra" com o motivo (risco aceito, fora de área), ou em "pendente". O inventário é o que depois guia a correção do legado em lotes por regra.

## O padrão verifica a si mesmo

Um **teste de documento** reprova: regra sem um dos seis campos, ID duplicado ou com prefixo errado, molde que não existe, referência de outra versão, glob de rule que não casa nenhum arquivo, ID citado que não existe, item do inventário em dois lugares ou em nenhum. ENXUTO dispensa: dez regras se conferem lendo.
