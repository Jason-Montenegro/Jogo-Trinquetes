<div align="center">

# Ecommerce Project

**Ecommerce site selling videogames, lego sets, and card collectibles.**

[![Node.js](https://img.shields.io/badge/Node.js-26%2B-339933?style=for-the-badge&logo=node.js)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?style=for-the-badge&logo=typescript)](https://www.typescriptlang.org/)
[![Vue.js](https://img.shields.io/badge/Vue-3-green?style=for-the-badge&logo=vue.js)](https://vuejs.org/)

[**Live App**](https://industria-proyecto-ecommerce.vercel.app/)

</div>

## What is the Ecommerce Project?

The Ecommerce Project is a full-stack web app that sells videogames, lego sets,
and card collectibles. Customers can browse the catalog, add items to their
cart, and complete purchases.

## Tech stack

- **Frontend:** Nuxt (Vue 3)
- **Backend:** Nuxt server API routes (Nitro)
- **Database:** PostgreSQL via [Neon](https://neon.tech)
- **ORM:** [Drizzle ORM](https://orm.drizzle.team)
- **Hosting:** [Vercel](https://vercel.com)

## Getting Started

**Requirements:** Node.js 26+, npm

1. Clone the repo and check out `develop`:

```
git clone https://github.com/Jason-Montenegro/ecommerce-industria.git
cd ecommerce-industria
git checkout develop
```

1. Install dependencies:

```
npm install
```

1. Get the environment variables. Ask Jason for the `.env` file, this is because
the vercel project is on the free plan and it doesn't allow to invite
collaborators to the deployed project.

2. Run the dev server:

```
npm run dev
```

## Branching workflow

- `main` - production. Reflects what's live. **Only Jason merges into `main`
and pushes it.**
- `develop` - integration branch. All feature work gets merged here first.
- `feature/<name>` - one branch per feature, always branched off `develop`.

### Working on a feature

```
git checkout develop
git pull
git checkout -b feature/<name>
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
├── app/
│   ├── pages/          # routes (file-based routing)
│   └── components/     # reusable Vue components
├── server
│   ├── api/            # backend endpoints
│   └── db/
│       ├── index.ts    # Drizzle client instance
│       └── schema.ts   # database table definitions
├── drizzle/            # generated migration files
├── drizzle.config.ts   # Drizzle Kit config (schema location + DB connection)
├── nuxt.config.ts      # Nuxt project configuration
└── tsconfig.json       # TypeScript configuration
```

## Database changes

Whenever `server/db/schema.ts` changes, generate a migration file and apply it:

```
npx drizzle-kit generate
npx drizzle-kit migrate
```

`generate` compares your schema to the last known state and writes a new SQL
migration file into `./drizzle`. `migrate` applies any pending migration files
to the database defined by `DATABASE_URL` in your local `.env`.

Commit the generated migration files in `./drizzle` to git. Never edit a
migration file after it's been committed and applied; if you need to change
something, create a new migration on top of it.

If you pull changes from `develop` and see new files in `./drizzle`,
run `npx drizzle-kit migrate` locally to bring your own database up to date
before continuing work.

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
