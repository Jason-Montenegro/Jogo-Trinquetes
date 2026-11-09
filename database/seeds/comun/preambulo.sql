-- shared by every seed through \ir comun/preambulo.sql
-- run.sh only lists the files in seeds/, so this one is not listed as a seed

\set ON_ERROR_STOP 1

-- every test user logs in with Prueba123!
-- the hash is what Password.hash() stores; if Password.ts changes, generate it again from backend/:
-- npx tsx -e 'import("./models/Password.ts").then(async ({ default: P }) => console.log(await P.hash("Prueba123!")))'
\set hash_prueba 'scrypt$4effd5e5d271d6a9f231314edf52a706$52fb03c655c3d02e43027d776e2983c7599551937a2b8ced38752ffd8f468958f78d4ef17207fee170aba5560bba4642a5c078ee3364134c27da59936aba84e0'

-- seeds do not depend on each other, so each one expects a freshly initialized database
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM usuario) OR EXISTS (SELECT 1 FROM producto) THEN
    RAISE EXCEPTION 'The database already has data: run npm run db:reset before loading a seed';
  END IF;
END $$;
