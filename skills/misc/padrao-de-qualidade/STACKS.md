# Ferramentas por stack

Leia só a seção da stack medida. Cada linha é uma candidata: confirme a flag no `--help` da versão instalada antes de escrever o check, e rode a ferramenta uma vez no projeto antes de prometer baseline.

As seções Laravel e HTML estático foram exercitadas em projeto real. A de TypeScript ainda não: meça e corrija este arquivo quando a ferramenta se comportar diferente.

## Laravel e PHP

| Check | Ferramenta |
|---|---|
| Formato | Pint em modo `--test` |
| Análise estática | Larastan nível 5, com baseline gerado; só erro novo reprova |
| Teste de documento e de arquitetura | PHPUnit com filtro; os fatos do código vêm de leitura por AST (`nikic/php-parser`), sem subir o app |
| Dependência | `composer audit --format=json` comparado a um baseline de advisories |
| Segredo | gitleaks em container, sobre os commits da branch e a árvore não commitada, imprimindo arquivo e linha, nunca o valor |
| Doc da versão | Laravel Boost, só o MCP e só a busca na doc. O instalador dele anexa guidelines genéricas ao `CLAUDE.md` e escreve config que não roda em Docker: instale o pacote e registre o servidor à mão. |

Áreas que a evidência costuma sustentar: comandos Artisan, HTTP externo, Livewire, jobs e scheduler, migrations, transação e concorrência, validação de entrada, testes, dinheiro e tipos, idiomas do framework, camadas.

## TypeScript e Node

| Check | Candidata |
|---|---|
| Formato e lint | Prettier `--check` ou Biome; ESLint com as supressões em lote da própria ferramenta como baseline |
| Análise estática | `tsc --noEmit`. O compilador não tem baseline: se o projeto não passa limpo, o check compara a lista de erros com um arquivo versionado e reprova só o que é novo |
| Teste de arquitetura | dependency-cruiser para fronteira entre módulos; teste no runner do projeto (Vitest, Jest, `node --test`) para regra que lê o fonte |
| Dependência | o `audit` do gerenciador de pacotes em JSON, contra baseline |
| Segredo | gitleaks, como acima |

Áreas prováveis: fronteira entre módulos, chamada HTTP externa, validação de entrada na borda (schema), tratamento de erro assíncrono, estado no cliente, testes.

## HTML estático

Tier ENXUTO quase sempre. Sem `package.json`, as ferramentas rodam por `npx` ou container, e o comando é um `check.sh` na raiz.

| Check | Candidata |
|---|---|
| Marcação | html-validate |
| Links | um verificador de link interno e externo (lychee, linkinator) |
| Acessibilidade | pa11y ou axe sobre as páginas principais |
| Peso | tamanho de imagem e de página contra um teto escrito |
| Segredo | gitleaks: chave de API em HTML é o defeito clássico |

Num monorepo de landings (67 páginas, deploy por script), o que a evidência sustentou não foi ferramenta genérica, e sim um check próprio de poucas dezenas de linhas por regra do negócio: arquivo citado existe na pasta, tags de anúncio presentes, atributos de vídeo, repasse de parâmetros ao checkout, estouro horizontal em três larguras. Três lições dessa rodada:

- leia a marcação com um parser de HTML, nunca com regex: bloco comentado e conteúdo de `<script>` viram falso achado, e a medição rápida por regex errou os números da proposta;
- o portão é o script de deploy, que roda o check da página que vai subir;
- checagem em navegador sem tela custa segundos por página e minutos para o repositório inteiro (67 páginas em 3 larguras: 7 min): fica fora da checagem rápida, mas rode-a inteira uma vez para fechar a lista de exceções;
- meça antes de estimar: a primeira estimativa (45 min) veio de uma página só, com a subida do navegador dentro.

Regras prováveis: toda imagem com `alt` e dimensões, um `h1` por página, metadados de compartilhamento, script de terceiro declarado, formulário com destino conferido.

## Outra stack

Preencha as cinco linhas (formato, análise estática, teste de arquitetura, dependência, segredo) com a ferramenta nativa da stack. A que não existir fica de fora e a proposta diz qual. Depois de exercitada, acrescente a seção aqui.
