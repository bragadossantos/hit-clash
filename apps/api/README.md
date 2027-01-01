# Hit Clash API (Django)

Backend REST em **Django + DRF + SimpleJWT** (ver [`docs/05-modelo-de-dados.md`](../../docs/05-modelo-de-dados.md) e [`docs/06-api-e-tempo-real.md`](../../docs/06-api-e-tempo-real.md)).

## Configuração local

```bash
python -m venv .venv
# Windows PowerShell
.\.venv\Scripts\Activate.ps1
# Linux / macOS
source .venv/bin/activate

pip install -r requirements.txt
python manage.py migrate
python manage.py runserver
```

> Sem `DATABASE_URL`, a API usa SQLite (`db.sqlite3`) para desenvolvimento rápido e testes. Com `DATABASE_URL=postgres://...` (ver `.env.example` na raiz e `docker compose up -d`), liga-se ao PostgreSQL.

## Testes

```bash
python manage.py test
```

## Normalização de catálogo

```bash
python manage.py normalize_catalog <version_uuid> --publish
```

## Endpoints implementados (Fase 1)

- `POST /api/v1/auth/register`
- `POST /api/v1/auth/login`
- `POST /api/v1/auth/refresh`
- `POST /api/v1/auth/logout`
- `GET / PATCH /api/v1/me`
- `GET / POST /api/v1/me/collection`
- `DELETE /api/v1/me/collection/<entity_id>`
- `GET /api/v1/players/<user_id>`
- `GET /api/v1/catalog/entities?kind=&q=&cursor=`
- `GET /api/v1/catalog/entities/<id>`
- `GET /api/v1/catalog/versions/current`
