<div align="center">

# Ecommerce Project: Jogo Trinquetes

**Jogo Trinquetes sells videogames, lego sets, and card collectibles.**

[![Node.js](https://img.shields.io/badge/Node.js-26%2B-339933?style=for-the-badge&logo=node.js)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-6.x-3178C6?style=for-the-badge&logo=typescript)](https://www.typescriptlang.org/)
[![Vue.js](https://img.shields.io/badge/Vue-3-green?style=for-the-badge&logo=vue.js)](https://vuejs.org/)
[![Docker](https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white)](https://www.docker.com/)

</div>

## What is the Jogo Trinquetes?

Jogo Trinquetes is a full-stack web app that sells videogames, lego sets,
and card collectibles. Customers can browse the catalog, add items to their
cart, and complete purchases. And the admin can manage the catalog, including
adding new products, updating existing ones, and removing products that are no
longer available.

## Tech stack

- **Frontend:** Nuxt (Vue 3)
- **Backend:** Express (Node.js)
- **Database:** PostgreSQL (runs in a Docker container for development)
- **ORM:** [Drizzle ORM](https://orm.drizzle.team)
- **Environment:** Docker Compose

## Getting Started

**Requirements:** [Docker Desktop](https://www.docker.com/products/docker-desktop/)

### Usage

Clone the repository:

```bash
git clone https://github.com/Jason-Montenegro/ecommerce-industria.git
cd ecommerce-industria
```

You don't need Postgres installed, Docker runs the app and the database. You do
need Node 26+ on your machine for the linter, formatter and pre-commit hook.
Install the dependencies for the root, frontend, and backend:

```bash
npm install
npm install --prefix frontend
npm install --prefix backend
```

Create your env files from the examples:

```bash
cp .env.example .env
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

The backend .env file requires a `JWT_SECRET` variable. You can generate a
random secret with the following command:

```bash
openssl rand -base64 32
```

The root .env file is used for the database credentials. Replace every
`change-me` before the first start: `POSTGRES_*` is the superuser, used only by
the database scripts, `APP_DB_PASSWORD` is the role the backend connects with,
and each developer gets their own login role (`backend`, `jason`, etc.) to
connect to the database on `localhost:5432`.

Make sure ports 3000, 8000 and 5432 are available on your machine. If you have
other apps running on those ports, stop them. Start docker and then run the
following command to start the application:

```bash
docker compose up --build
```

The first time you run the command, it will take a few minutes to download the
Docker images and build the containers. The backend will fail to start at this
point because the database has no tables yet, that's expected. Open another
terminal in the project root and initialize the database (roles, tables and the
base data the app needs), this also restarts the backend:

```bash
npm run db:init
```

The database is empty after that. To load test data, check the available seeds:

```bash
npm run db:seeds
```

And load one of them:

```bash
npm run db:seed <seed-name>
```

Each seed expects a freshly initialized database and fails if there's already
data. To switch to another seed, wipe the database and load it in one step:

```bash
npm run db:fresh <seed-name>
```

Every user in the seeds logs in with the password `Prueba123!`. The admin and
client usernames of each seed are listed at the top of its file in
`database/seeds/`.

The database can change however you like through the scripts, check the root
package.json for the available scripts. You can also run the following command to see the available commands:

```bash
npm run db:help
```

The frontend will be available at <http://localhost:3000> and the backend at
<http://localhost:8000>. The backend only exposes the API endpoints to the
frontend.

Some useful commands for managing the Docker containers are:

```bash
docker compose up -d --build            # start in the background
docker compose logs -f <service-name>   # follow the logs of one service (backend, frontend, database)
docker compose down                     # stop everything, keeps the database data
docker compose down -v                  # stop everything and delete the database data
```

After a `docker compose down -v` you have to run `npm run db:init` again.

#### Admin view

In the application, there are client and admin users. Admin users can't
register from the app. Every `caso_*` seed already includes one, but on an
empty database or with the `catalogo` seed you have to create it yourself.

With the containers running, open another terminal in the project root, replace
the placeholders and run the following command. The username must be 3 to 30
characters long, and the password 8 to 128 characters long and not a common
password:

```bash
npm run admin:create -- <username> <email> <password>
```

This command will create an admin user with the specified username, email, and
password. You can then access the admin panel using these credentials.

### Development workflow

Create a new branch for your feature work:

```bash
git switch -c feature/<name>
```

Once you're done, commit your changes and push the branch to GitHub. Open a pull
request to merge your feature branch into `develop`. Get it reviewed by another
person before merging. After merging, delete the feature branch.

## Project structure

```
├── docker-compose.yml      # app services (frontend, backend, database) and tools (db-tools, migrate-database)
├── .env.example            # database credentials format (copy to .env)
├── .husky/                 # pre-commit hook (runs lint + format check)
├── package.json            # root scripts: lint, format, check and db:* (run npm run db:help)
├── database/               # everything the database needs besides the tables
│   ├── run.sh              # entry point of the db-tools container (roles, base, drop, seed, seeds, help)
│   ├── roles/
│   │   ├── roles.sql       # group roles (app_user, dev_user) and login roles (backend, developers)
│   │   └── privileges.sql  # database, schema and table privileges, including future tables
│   ├── base/               # data the app needs to work (provinces, cantons, districts, client categories)
│   ├── maintenance/
│   │   └── drop.sql        # drops every object in the database, keeps the roles
│   └── seeds/              # independent test cases, each one loads on a freshly initialized database
│       ├── comun/
│       │   └── preambulo.sql  # shared by every seed: test password hash, empty-database check, price helper
│       ├── catalogo.sql    # full product catalog with images
│       └── caso_*.sql      # test cases
├── design/                 # UI design mockups (admin-side, client-side)
├── frontend/               # Nuxt app
│   ├── app/
│   │   ├── pages/          # routes (home, catalogo, sobre-nosotros, admin)
│   │   ├── layouts/        # default and admin layouts
│   │   ├── components/     # Vue components
│   │   ├── composables/    # shared logic (API access)
│   │   ├── middleware/     # route guards (admin, client, guest)
│   │   ├── utils/          # API helpers, price formatting, navigation
│   │   ├── data/           # admin types and sample order data
│   │   └── assets/css/     # global styles and design tokens
│   ├── public/             # static files (favicon, images)
│   ├── nuxt.config.ts      # Nuxt project configuration
│   ├── Dockerfile
│   └── .env.example        # API urls (copy to .env)
└── backend/                # Express API
    ├── index.ts            # server entry point
    ├── routes/             # route definitions (auth, products, admin)
    ├── controllers/        # request handlers
    ├── services/           # business logic
    ├── repositories/       # database access (the only layer that uses Drizzle)
    ├── models/             # domain classes
    ├── dtos/               # request/response data shapes
    ├── errors/             # custom errors and error handler
    ├── middlewares/        # middleware functions (auth, validation, error handling)
    ├── scripts/            # CLI scripts
    ├── data/               # static data used by the app (common passwords list)
    ├── tests/              # automated tests
    ├── uploads/            # product images uploaded by admins (not versioned)
    ├── logs/               # backend logs (not versioned)
    ├── db/
    │   ├── index.ts        # Drizzle client instance
    │   └── schema.ts       # database table definitions
    ├── drizzle/            # migration files, the only source of the table structure
    ├── drizzle.config.ts   # Drizzle Kit config (schema location + DB connection)
    ├── Dockerfile
    └── .env.example        # backend port and JWT secret (copy to .env)
```

## AI usage

Claude was used as a support tool to learn and clarify Vue and TypeScript
concepts during the development of the project. It also helped resolve
questions about errors and conflicts, explore improvements to the CSS design of
the pages, and suggest slogans for the store. The brand logo was created with
the help of Claude. In addition, general recommendations were consulted on
libraries for securely storing passwords.

Claude's answers and suggestions were reviewed before being applied, and the team
made the final decisions for the project.

## Contributors

<a href="https://github.com/jason-montenegro">
  <img src="https://github.com/jason-montenegro.png" width="80" height="80"
    style="border-radius:50%" alt="jason-montenegro" />
</a>
<a href="https://github.com/enriqueramirezc">
  <img src="https://github.com/enriqueramirezc.png" width="80" height="80"
    style="border-radius:50%" alt="enriqueramirezc" />
</a>
<a href="https://github.com/JuanGauthier12">
  <img src="https://github.com/JuanGauthier12.png" width="80" height="80"
    style="border-radius:50%" alt="JuanGauthier12" />
</a>
<a href="https://github.com/juangonzalez5">
  <img src="https://github.com/juangonzalez5.png" width="80" height="80"
    style="border-radius:50%" alt="juangonzalez5" />
</a>
