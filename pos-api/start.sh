#!/bin/sh
set -e

echo "Esperando que PostgreSQL esté disponible..."

# Espera a que postgres acepte conexiones
until node -e "
  const { Client } = require('pg');
  const client = new Client({
    host:     process.env.DB_HOST,
    port:     process.env.DB_PORT,
    user:     process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
  });
  client.connect()
    .then(() => { client.end(); process.exit(0); })
    .catch(() => process.exit(1));
" 2>/dev/null; do
  echo "  postgres no disponible aún — reintentando en 2s..."
  sleep 2
done

echo "PostgreSQL disponible"

echo "Ejecutando migraciones..."
node dist/database/run-migrations.js

echo "Iniciando NestJS..."
exec node dist/main