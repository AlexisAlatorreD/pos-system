# POS System — Fullstack Enterprise

Sistema de punto de venta fullstack con Angular, NestJS y PostgreSQL.

---

## Stack tecnológico

| Capa        | Tecnología                          |
|-------------|-------------------------------------|
| Frontend    | Angular 17 · PrimeNG · TailwindCSS  |
| Backend     | NestJS · TypeScript · Swagger       |
| Base datos  | PostgreSQL 16 · TypeORM             |
| Auth        | JWT · Passport · bcrypt             |
| Infra       | Docker · nginx · Railway · Vercel   |

---

## Módulos del sistema

- **Auth** — Login, JWT, Refresh Token, Guards, Roles
- **Usuarios** — CRUD, activar/desactivar, paginación
- **Clientes** — CRUD, historial de compras
- **Productos** — CRUD, categorías, búsqueda por barcode
- **Inventario** — Movimientos IN/OUT, Kardex, alertas stock
- **Ventas** — POS, carrito, transacciones atómicas, ticket
- **Dashboard** — Métricas, gráficas Chart.js
- **Reportes** — Exportación Excel y PDF

---

## Roles

| Rol        | Permisos                                   |
|------------|--------------------------------------------|
| ADMIN      | Acceso total al sistema                    |
| MODERATOR  | Ventas, productos, inventario              |
| CLIENT     | Historial de compras propio                |

---

## Instalación local

### Requisitos
- Node.js 20+
- Docker Desktop
- npm 10+

### 1. Clonar el repositorio

```bash
git clone https://github.com/tu-usuario/pos-system.git
cd pos-system
```

### 2. Variables de entorno

```bash
cp .env.example .env
# Edita .env con tus valores
```

### 3. Levantar base de datos

```bash
docker compose up -d
```

### 4. Backend

```bash
cd pos-api
npm install
npm run migration:run
npm run seed
npm run start:dev
```

### 5. Frontend

```bash
cd pos-web
npm install
ng serve
```

### URLs

| Servicio  | URL                               |
|-----------|-----------------------------------|
| Frontend  | http://localhost:4200             |
| API       | http://localhost:3000/api/v1      |
| Swagger   | http://localhost:3000/api/docs    |
| pgAdmin   | http://localhost:5050             |

### Credenciales de prueba

```
Email:    admin@pos.dev
Password: Admin1234!
Rol:      ADMIN
```

---

## Deploy con Docker

```bash
# Copiar y configurar variables
cp .env.example .env

# Deploy completo
./deploy.sh
```

---

## Scripts útiles

```bash
# Backend
npm run start:dev          # desarrollo con hot reload
npm run build              # compilar TypeScript
npm run migration:generate # generar migración desde entidades
npm run migration:run      # ejecutar migraciones pendientes
npm run migration:revert   # revertir última migración
npm run seed               # crear usuario admin

# Frontend
ng serve                   # desarrollo
ng build --configuration production  # build producción
```

---

## Arquitectura

```
pos-system/
├── pos-api/                 # Backend NestJS
│   └── src/
│       ├── auth/            # JWT, Guards, Strategies
│       ├── users/           # CRUD usuarios
│       ├── customers/       # CRUD clientes
│       ├── products/        # Productos y categorías
│       ├── inventory/       # Movimientos, Kardex
│       ├── sales/           # Ventas, transacciones
│       ├── dashboard/       # Métricas y estadísticas
│       ├── reports/         # Reportes y exportaciones
│       ├── common/          # Guards, decoradores, filtros
│       └── database/        # Migrations, seed
│
└── pos-web/                 # Frontend Angular
    └── src/app/
        ├── core/            # Guards, interceptors, modelos
        ├── shared/          # Componentes reutilizables
        ├── auth/            # Login
        ├── dashboard/       # Dashboard con gráficas
        ├── users/           # Gestión usuarios
        ├── products/        # Catálogo de productos
        ├── inventory/       # Inventario y kardex
        ├── sales/           # POS y historial
        └── reports/         # Reportes Excel/PDF
```

---

## Convención de commits

```
feat(auth):      jwt login implementation
feat(products):  create product CRUD
feat(sales):     atomic transaction POS
fix(inventory):  stock validation on OUT movement
docs(readme):    add installation guide
```

---

## Principios aplicados

- **SOLID** — Servicios con responsabilidad única
- **Clean Code** — Naming claro, sin lógica duplicada
- **Repository Pattern** — Acceso a datos centralizado
- **DTO Validation** — class-validator en todos los endpoints
- **Soft Delete** — Datos nunca se borran físicamente
- **Transacciones DB** — Ventas e inventario son atómicos
- **JWT + Roles** — Autenticación y autorización en todos los endpoints
- **Lazy Loading** — Módulos Angular cargados bajo demanda

---

## Licencia

MIT