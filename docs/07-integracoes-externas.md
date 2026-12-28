# 7. Integrações externas

Regra geral: cada integração segue os termos de utilização da fonte. Antes de cada implementação, confirmar os termos
em vigor (estão sujeitos a alteração).

## 7.1 Spotify (Web API)

**Usa para:** popularidade de artistas, faixas e álbuns; dados de catálogo (nome, ano, imagens de capa); identificadores.

**Não tem (confirmar):** total de streams e histórico de paradas. Estes dados vêm de outra fonte.

**Regras a respeitar (verificar nos termos atuais):**
- Não usar conteúdo da Spotify para treinar modelos de IA.
- Mostrar a marca e a atribuição exigidas nas imagens e dados.
- Não guardar conteúdo além do permitido pelos termos; guardar identificadores e atualizar.
- Reproduzir música completa exige o Spotify Web Playback SDK e conta Premium do utilizador. Pré-visualizações têm regras próprias.

**Autenticação:** Client Credentials para dados públicos; Authorization Code com PKCE se for preciso dados do utilizador.

## 7.2 YouTube (Data API v3)

**Usa para:** visualizações, gostos e comentários de vídeos de artistas e músicas (atributo "Vídeo").

**Campos principais:** `statistics.viewCount`, `statistics.likeCount`, `statistics.commentCount`.

**Limitações:**
- Quota diária por projeto. Planear chamadas em lote e cache.
- Os números são **totais atuais**. Para histórico, guardar uma leitura por dia em `raw_stat`.
- Não guardar mais do que os termos permitem; atualizar as contagens.
- Não pode ser usado para reproduzir vídeos dentro do jogo sem o player oficial.

**Mapeamento de canal:** cada artista pode ter um canal oficial. A associação faz-se por ID guardado em `entity.external_ids`, validada pelo júri quando necessário.

## 7.3 Paradas (fonte a definir)

Para "o álbum mais ouvido nas paradas no ano", é preciso uma fonte de rankings publicada por entidade licenciada.

**Opções a avaliar:**
- Rankings publicados com licença de uso para aplicações;
- Entrada manual validada pelo júri a partir de publicações oficiais;
- Dados abertos de paradas, se existirem para o mercado alvo.

Até haver fonte definida, o atributo "Paradas" fica sem dados e a carta recebe 0 nessa categoria (ver `03`).

## 7.4 Prémios

Fontes possíveis: registos oficiais de cerimónias e bases de dados públicas de prémios. Cada prémio é um registo com
`entity_id`, `premio`, `ano`, `fonte`. A contagem por carta é agregada na ingestão.

## 7.5 Outras fontes (a definir)

| Atributo | Fonte candidata | Estado |
|---|---|---|
| Recordes | A definir | Pendente |
| Marca e alcance | A definir | Pendente |
| DJ e rádio | A definir | Pendente |
| Metadados de álbuns e artistas | MusicBrainz (dados abertos, licença própria) | A avaliar |

Cada fonte nova precisa de: termos de uso revistos, quotas, política de atribuição e um registo em `raw_stat`.

## 7.6 Arrefecimento e cache

- Recolha diária para vídeo e streaming; semanal ou mensal para prémios e paradas.
- Cache de respostas de API no servidor, com validade por tipo de dado.
- Falha de uma fonte não bloqueia a publicação de uma versão: usa-se o último valor válido e regista-se o aviso.

## 7.7 Imagens

- Imagens de capas e artistas vêm das fontes e obedecem às regras de atribuição.
- O jogo não guarda cópias de imagens além do necessário para cache. Preferência por URLs e cache de CDN dentro das condições permitidas.
- Imagens sem licença clara são substituídas por arte própria (identidade visual, ver `08`).

## 7.8 Lista de verificação antes de ativar uma integração

- [ ] Termos de uso lidos e registados (data e versão).
- [ ] Atribuição implementada onde é exigida.
- [ ] Quotas e limites de taxa configurados.
- [ ] Credenciais guardadas em variáveis de ambiente, nunca no código.
- [ ] Falhas tratadas e registadas.
- [ ] Revisão jurídica feita para uso comercial.
