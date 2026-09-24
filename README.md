<div align="center">

# Ecommerce Project

**Ecommerce site selling videogames, lego sets, and card collectibles.**

[![Node.js](https://img.shields.io/badge/Node.js-26%2B-339933?style=for-the-badge&logo=node.js)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-6.x-3178C6?style=for-the-badge&logo=typescript)](https://www.typescriptlang.org/)
[![Vue.js](https://img.shields.io/badge/Vue-3-green?style=for-the-badge&logo=vue.js)](https://vuejs.org/)
[![Docker](https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white)](https://www.docker.com/)

</div>

## What is the Ecommerce Project?

The Ecommerce Project is a full-stack web app that sells videogames, lego sets,
and card collectibles. Customers can browse the catalog, add items to their
cart, and complete purchases.

## Tech stack

- **Frontend:** Nuxt (Vue 3)
- **Backend:** Express (Node.js)
- **Database:** PostgreSQL (runs in a Docker container for development)
- **ORM:** [Drizzle ORM](https://orm.drizzle.team)
- **Environment:** Docker Compose

## Getting Started

**Requirements:** [Docker Desktop](https://www.docker.com/products/docker-desktop/)

You don't need Postgres installed, Docker runs the app and the database. You do
need Node 26+ on your machine for the linter, formatter and pre-commit hook (see
[Linting and formatting](#linting-and-formatting)).

1. Clone the repo and check out `develop`:

   ```
   git clone https://github.com/Jason-Montenegro/ecommerce-industria.git
   cd ecommerce-industria
   git checkout develop
   ```

2. Create your env files from the examples:

   ```
   cp .env.example .env
   cp backend/.env.example backend/.env
   cp frontend/.env.example frontend/.env
   ```

3. Open the root `.env` and change `POSTGRES_PASSWORD` to whatever you want. The
   other values work as they are.

4. Start everything:

   ```
   docker compose up --build
   ```

5. In a second terminal, create the database tables:

   ```
   docker compose exec backend npm run db:migrate
   ```

Now you have:

- Frontend: <http://localhost:3000>
- Backend: <http://localhost:8000>

### Useful commands

These commands are for development purposes only. The database data is persisted in a Docker volume, so you can stop and start the containers without losing your data.
You'd already have run `docker compose up --build` to start everything.

```
docker compose up -d --build   # start in the background
docker compose logs -f backend # follow the logs of one service
docker compose down            # stop everything, keeps the database data
docker compose down -v         # stop everything and delete the database data
docker volume prune            # delete all unused volumes
```

### Things to know

- The code is mounted into the containers, so changes you make show up right
  away without rebuilding.
- The database user and password are set the first time the database is
  created. If you change them in `.env` later, nothing happens until you reset
  the data with `docker compose down -v`.
- Inside Docker the services talk to each other by name (`backend`,
  `postgresdb`), not `localhost`. `localhost` only works from the browser.
- This setup is for development only.

## Linting and formatting

The project uses ESLint for linting and Prettier for formatting. A
[Husky](https://typicode.github.io/husky/) pre-commit hook runs both before
every commit, and the commit is blocked if something fails.

The hook runs on your machine, not in Docker, so install the dependencies
locally once (this also sets up the hook):

```
npm install
npm install --prefix frontend
npm install --prefix backend
```

Then from the project root:

```
npm run check         # lint and format check (what the pre-commit hook runs)
npm run lint          # lint frontend and backend
npm run lint:frontend # lint only the frontend
npm run lint:backend  # lint only the backend
npm run format        # format everything with Prettier
npm run format:check  # check formatting without changing files
```

Each project also has its own `lint` and `lint:fix` scripts in `frontend/` and
`backend/`. If the hook fails on formatting, run `npm run format` and commit
again.

## Branching workflow

- `main` - production. Reflects what's live.
- `develop` - integration branch. All feature work gets merged here first.
- `feature/<name>` - one branch per feature, always branched off `develop`.

### Working on a feature

```
git switch -c feature/<name>
```

Make your changes, then:

```
git add .
git commit -m "describe what you did"
git push -u origin feature/<name>
```

Open a pull request on GitHub: `feature/<name>` to `develop`. Get it
reviewed by another person before merging. After merging, delete the feature
branch.

## Project structure

```
├── docker-compose.yml      # frontend, backend and database for development
├── .env.example            # database credentials format (copy to .env)
├── .husky/                 # pre-commit hook (runs lint + format check)
├── package.json            # root scripts: lint, format, check
├── frontend/               # Nuxt app
│   ├── app/
│   │   ├── pages/          # routes
│   │   └── components/     # reusable Vue components
│   ├── nuxt.config.ts      # Nuxt project configuration
│   ├── Dockerfile
│   └── .env.example        # API urls (copy to .env)
└── backend/                # Express API
    ├── index.ts            # server entry point
    ├── db/
    │   ├── index.ts        # Drizzle client instance
    │   └── schema.ts       # database table definitions
    ├── drizzle/            # generated migration files
    ├── drizzle.config.ts   # Drizzle Kit config (schema location + DB connection)
    ├── Dockerfile
    └── .env.example        # backend port (copy to .env)
```

## Database changes

Whenever `backend/db/schema.ts` changes, generate a migration file and apply it.
Run these inside the backend container:

```
docker compose exec backend npm run db:generate
docker compose exec backend npm run db:migrate
```

`generate` compares your schema to the last known state and writes a new SQL
migration file into `backend/drizzle`. `migrate` applies any pending migration
files to the database in the Postgres container. The `DATABASE_URL` is built by
`docker-compose.yml` from the values in your root `.env`.

Commit the generated migration files in `backend/drizzle` to git. Never edit a
migration file after it's been committed and applied; if you need to change
something, create a new migration on top of it.

If you pull changes from `develop` and see new files in `backend/drizzle`,
run `docker compose exec backend npm run db:migrate` to bring your own database
up to date before continuing work.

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
