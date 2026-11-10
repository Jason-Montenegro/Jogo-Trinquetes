\set ON_ERROR_STOP 1

-- group roles: they hold the privileges
DO $$ BEGIN CREATE ROLE app_user NOLOGIN; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE ROLE dev_user NOLOGIN; EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- login roles
DO $$ BEGIN CREATE ROLE backend LOGIN; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE ROLE jason LOGIN; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE ROLE juangonz LOGIN; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE ROLE juandi LOGIN; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE ROLE enrique LOGIN; EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- all passwords are psql variables; ALTER keeps them in sync with the .env on every run
ALTER ROLE backend WITH PASSWORD :'backend_pass' CONNECTION LIMIT 15;
ALTER ROLE jason WITH PASSWORD :'jason_pass' CONNECTION LIMIT 10;
ALTER ROLE juangonz WITH PASSWORD :'juangonz_pass' CONNECTION LIMIT 10;
ALTER ROLE juandi WITH PASSWORD :'juandi_pass' CONNECTION LIMIT 10;
ALTER ROLE enrique WITH PASSWORD :'enrique_pass' CONNECTION LIMIT 10;

GRANT dev_user TO jason, juangonz, juandi, enrique;
GRANT app_user TO backend;