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

The root .env file is currently used for the database credentials. For now,
there are hardcoded passwords for the users. Later on, these will be moved for
deployment purposes. For now, just set the `APP_DB_USER` and `APP_DB_PASSWORD`
to whichever user available you want (root, jason, enrique, juandi, juangonz).

Make sure ports 3000 and 8000 are available on your machine. If you have other
apps running on those ports, stop them. Start docker and then run the following
command to start the application:

```bash
docker compose up --build
```

The frontend will be available at <http://localhost:3000> and the backend at
<http://localhost:8000>. The backend only exposes the API endpoints to the
frontend.

The database data is persisted in a Docker volume, so you can stop and start the
containers without losing your data.

Some useful commands for managing the Docker containers are:

```bash
docker compose up -d --build            # start in the background
docker compose logs -f <container-name> # follow the logs of one service
docker compose down                     # stop everything, keeps the database data
docker compose down -v                  # stop everything and delete the database data
```

#### Admin view

In the application, there are client and admin users. Admin users must be
created directly in the running environment. To create an admin user follow
the following instructions.

Inside another terminal in the project root, copy the following command, replace
the placeholders with the actual values (make sure the password is at least 8
characters long) and run it:

```bash
docker compose exec backend npm run admin:create -- <username> <email> <password>
```

This command will create an admin user with the specified username, email, and
password. You can then access the admin panel using these credentials.

Currently, the login module is not yet implemented. Instead, the only way to
access the admin panel is by authenticating with the credentials of an admin
user in the browser's console. To do this, follow the steps below:

1. Open the following URL in your browser: <http://localhost:3000/admin>.

2. Open the browser's developer console (usually by pressing F12 or
right-clicking and selecting "Inspect" or "Inspect Element").

3. In the console, copy the next command, replace the placeholder values with the
actual credentials of the admin user you created earlier and run it:

   ```javascript
   await fetch('http://localhost:8000/api/v1/auth/login', {
     method: 'POST',
     headers: { 'Content-Type': 'application/json' },
     credentials: "include",
     body: JSON.stringify({ username: '<username>', password: '<password>' })
   }).then((r) => r.json());
   ```

This command will send a login request to the backend and return a JSON response
containing the authentication confirmation. The response should look like this:

```json
{
  "user": {
    "username": "<username>",
    "email": "<email>",
    "role": "admin"
  }
}
```

Refresh the page and you will be logged in as an admin user.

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
├── docker-compose.yml      # frontend, backend and database for development
├── .env.example            # database credentials format (copy to .env)
├── .husky/                 # pre-commit hook (runs lint + format check)
├── package.json            # root scripts: lint, format, check
├── db-seed/                # database seed data (products, users)
├── design/                 # UI design mockups (admin-side, client-side)
├── frontend/               # Nuxt app
│   ├── app/
│   │   ├── pages/          # routes (home, catalogo, sobre-nosotros, admin)
│   │   ├── layouts/        # default and admin layouts
│   │   ├── components/     # Vue components
│   │   ├── composables/    # shared logic (API access)
│   │   ├── utils/          # API helpers, price formatting, navigation
│   │   ├── data/           # static product data and category options
│   │   └── assets/css/     # global styles and design tokens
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
    ├── db/
    │   ├── index.ts        # Drizzle client instance
    │   └── schema.ts       # database table definitions
    ├── drizzle/            # generated migration files
    ├── drizzle.config.ts   # Drizzle Kit config (schema location + DB connection)
    ├── Dockerfile
    └── .env.example        # backend port (copy to .env)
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
