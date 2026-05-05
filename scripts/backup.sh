#!/bin/bash
# Backup do banco de dados PostgreSQL do SisChurras
# Uso: ./scripts/backup.sh [caminho-de-saida.sql.gz]

set -euo pipefail

TIMESTAMP=$(date +"%Y-%m-%d_%H%M%S")
BACKUP_DIR="$(dirname "$0")/../backups"
OUTPUT="${1:-${BACKUP_DIR}/sischurras_${TIMESTAMP}.sql.gz}"

# Cria diretório de backups se não existir
mkdir -p "$(dirname "$OUTPUT")"

# Carrega variáveis de ambiente se .env existir
if [ -f "$(dirname "$0")/../.env" ]; then
  export $(grep -v '^#' "$(dirname "$0")/../.env" | xargs)
fi

# Extrai componentes da DATABASE_URL
# Formato: postgresql://USER:PASSWORD@HOST:PORT/DBNAME
DB_URL="${DATABASE_URL:-postgresql://sischurras:sischurras123@localhost:5432/sischurras}"
DB_USER=$(echo "$DB_URL" | sed 's|postgresql://\([^:]*\):.*|\1|')
DB_PASS=$(echo "$DB_URL" | sed 's|postgresql://[^:]*:\([^@]*\)@.*|\1|')
DB_HOST=$(echo "$DB_URL" | sed 's|.*@\([^:]*\):.*|\1|')
DB_PORT=$(echo "$DB_URL" | sed 's|.*:\([0-9]*\)/.*|\1|')
DB_NAME=$(echo "$DB_URL" | sed 's|.*/\([^?]*\).*|\1|')

echo "📦 Iniciando backup de ${DB_NAME}@${DB_HOST}:${DB_PORT}..."
echo "📁 Arquivo de saída: ${OUTPUT}"

# Se usando Docker, usa pg_dump via container
if docker ps --filter name=sischurras-db --filter status=running -q 2>/dev/null | grep -q .; then
  docker exec sischurras-db pg_dump \
    -U "$DB_USER" \
    -d "$DB_NAME" \
    --no-owner \
    --no-acl \
    | gzip > "$OUTPUT"
else
  # Usa pg_dump local
  PGPASSWORD="$DB_PASS" pg_dump \
    -h "$DB_HOST" \
    -p "$DB_PORT" \
    -U "$DB_USER" \
    -d "$DB_NAME" \
    --no-owner \
    --no-acl \
    | gzip > "$OUTPUT"
fi

SIZE=$(du -sh "$OUTPUT" | cut -f1)
echo "✅ Backup concluído: ${OUTPUT} (${SIZE})"

# Remove backups com mais de 30 dias
find "$(dirname "$OUTPUT")" -name "sischurras_*.sql.gz" -mtime +30 -delete 2>/dev/null && \
  echo "🗑️  Backups antigos (>30 dias) removidos"
