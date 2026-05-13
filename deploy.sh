#!/bin/bash
set -e

echo "Iniciando deploy POS System..."

# Verificar que existe el .env
if [ ! -f .env ]; then
  echo "Error: No existe el archivo .env"
  echo "   Copia .env.example a .env y configura las variables"
  exit 1
fi

echo "Construyendo imágenes..."
docker compose -f docker-compose.prod.yml build --no-cache

echo "⬇Bajando servicios actuales..."
docker compose -f docker-compose.prod.yml down

echo "Levantando servicios..."
docker compose -f docker-compose.prod.yml up -d

echo "Esperando que la DB esté lista..."
sleep 5

echo "Ejecutando migraciones..."
docker compose -f docker-compose.prod.yml exec api \
  node -e "
    const { AppDataSource } = require('./dist/database/data-source');
    AppDataSource.initialize()
      .then(() => AppDataSource.runMigrations())
      .then(() => { console.log('Migraciones ejecutadas'); process.exit(0); })
      .catch(e => { console.error(e); process.exit(1); });
  "

echo "   Deploy completado"
echo "   Frontend: http://localhost"
echo "   Backend:  http://localhost:3000"
echo "   Swagger:  http://localhost:3000/api/docs"