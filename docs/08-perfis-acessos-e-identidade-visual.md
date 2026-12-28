# 8. Perfis, acessos e identidade visual

## 8.1 Papéis

| Papel | Pode | Não pode |
|---|---|---|
| Jogador (`player`) | Gerir o próprio perfil e coleção; criar e entrar em salas; jogar | Alterar dados do catálogo ou resultados de torneios |
| Júri (`jury`) | Validar resultados de partidas de torneio; definir categorias de desafio | Alterar valores de origem |
| Organizador (`organizer`) | Criar torneios e atribuir júri | Alterar resultados validados sem registo de auditoria |
| Administrador (`admin`) | Gerir catálogo, versões, utilizadores e papéis | — |

Permissões por função no servidor. O cliente só esconde ecrãs; não é fonte de autorização.

## 8.2 Perfil de jogador

- Nome de utilizador e nome de exibição.
- Avatar.
- Géneros musicais favoritos (usados para a música de fundo e para sugestões de desafios).
- Rating e nível (Bronze a Mestre, ver `03`).
- Histórico de partidas e estatísticas de categorias.

## 8.3 Música de fundo

- Opcional e desligada por defeito.
- Escolhe-se pelos géneros e artistas favoritos do perfil.
- Sujeita às regras de reprodução da fonte (ver `07`). Sem reprodução de faixas completas sem integração autorizada.

## 8.4 Identidade visual

**Direção:** escuro, limpo, de alta qualidade, com influência do Spotify e do YouTube Music.

**Paleta base (proposta, a validar):**

| Token | Valor | Uso |
|---|---|---|
| `--bg-base` | `#0B0B0F` | Fundo principal |
| `--bg-surface` | `#17171F` | Cartões e painéis |
| `--text-primary` | `#FFFFFF` | Texto principal |
| `--text-secondary` | `#B3B3C0` | Texto secundário |
| `--accent` | `#1ED760` | Ações principais e vitória |
| `--accent-red` | `#FF3B5C` | Derrota e alertas |
| `--accent-gold` | `#F5C542` | Nível Ouro e destaques |

**Tipografia (proposta):** uma família sem serifa geométrica para títulos e uma neutra para texto (ex.: Inter ou similar). Tamanhos em escala modular.

**Cartas:**
- Proporção vertical, cantos arredondados, moldura por categoria.
- Cor de moldura por tipo: artista, álbum, música.
- Estatísticas em destaque com ícones simples.
- Arte da carta vem da fonte (ver `07`) ou de arte própria.

**Movimento:** transições suaves de 200 a 300 ms; revelação de cartas com animação curta; respeitar `prefers-reduced-motion`.

**Acessibilidade:** contraste mínimo WCAG AA; alvo de toque mínimo de 44 px; não depender só de cor para indicar vitória ou derrota.

## 8.5 Componentes de interface

- Cartão de entidade (artista, álbum, música).
- Lobby de sala (código, jogadores, modo).
- Seletor de mão (7 cartas).
- Painel de ronda (categoria, cartas, vencedor).
- Tabela de pontos e eliminação.
- Ecrã de resultado final.
- Ecrã de júri (validação).

## 8.6 Design tokens

Os tokens vivem em `packages/design-tokens` e são exportados como variáveis CSS e como constantes TypeScript. Alterar uma cor não exige tocar nos componentes.
