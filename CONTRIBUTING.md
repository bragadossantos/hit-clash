# Regras de Desenvolvimento e Fluxo Git — Hit Clash

Este documento define as convenções de branches, commits, Pull Requests e qualidade de código do projeto.

## Branches principais

| Branch | Papel |
|---|---|
| `main` | Branch de **release** (código estável pronto para produção). Recebe alterações apenas via Pull Request. |
| `develop` | Branch de **desenvolvimento e integração**. Onde o trabalho contínuo é reunido antes de uma release. |

## Branches de trabalho

Cada tarefa ou PR deve usar uma branch própria criada a partir de `develop` (ou de `main` apenas para `hotfix/`):

- `feat/<descricao-curta>` — nova funcionalidade (ex.: `feat/catalog-models`)
- `fix/<descricao-curta>` — correção de bug (ex.: `fix/tie-break-order`)
- `docs/<descricao-curta>` — documentação (ex.: `docs/api-endpoints`)
- `chore/<descricao-curta>` — configuração, tooling, CI, dependências (ex.: `chore/git-workflow-rules`)
- `refactor/<descricao-curta>` — refatoração sem alteração de comportamento
- `test/<descricao-curta>` — adição ou melhoria de testes
- `release/<versao>` — preparação de release para `main` (ex.: `release/v0.1.0`)
- `hotfix/<descricao-curta>` — correção urgente em `main` (depois sincronizada em `develop`)

## Fluxo de Pull Requests

1. Criar uma branch a partir de `develop`.
2. Implementar a alteração com commits pequenos e claros.
3. Garantir que os checks locais passam (`npm run typecheck`, `npm test`, `npm run build`).
4. Abrir **Pull Request**:
   - Trabalho diário: PR para `develop`.
   - Release: PR de `develop` (ou `release/<versao>`) para `main`.
5. O CI (`web-and-engine`) tem de estar verde antes do merge.
6. Não fazer *force push* nem apagar as branches `main` ou `develop`.

## Convenção de commits

Usamos [Conventional Commits](https://www.conventionalcommits.org/):

- `feat:` nova funcionalidade
- `fix:` correção de bug
- `docs:` documentação
- `chore:` configuração, build, dependências
- `refactor:` refatoração de código
- `test:` testes
- `ci:` integração contínua

Exemplo:

```text
feat(engine): add open field elimination tie-breaker
```

## Regras de qualidade do projeto

- **Idioma:** Português europeu (`pt-PT`) em textos de interface e documentação; código e identificadores em inglês.
- **Regras só no motor:** nenhuma regra de jogo em componentes React ou views Django.
- **Autoridade no servidor:** validar turno, mão, categoria e carta em todas as ações.
- **Testes primeiro para regras:** cada regra nova/alterada tem testes de caso normal e de limite.
- **Segredos:** nunca commitar `.env`, chaves de API ou tokens. Usar sempre `.env.example` como referência.
