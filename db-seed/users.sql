\set ON_ERROR_STOP 1

-- roles personales del equipo (se crean si no existen y su contraseña se sincroniza con el .env)
SELECT format('CREATE USER %I', 'jason') WHERE NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'jason') \gexec
SELECT format('ALTER USER %I WITH PASSWORD %L', 'jason', :'jason_pass') \gexec

SELECT format('CREATE USER %I', 'juangonz') WHERE NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'juangonz') \gexec
SELECT format('ALTER USER %I WITH PASSWORD %L', 'juangonz', :'juangonz_pass') \gexec

SELECT format('CREATE USER %I', 'juandi') WHERE NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'juandi') \gexec
SELECT format('ALTER USER %I WITH PASSWORD %L', 'juandi', :'juandi_pass') \gexec

SELECT format('CREATE USER %I', 'enrique') WHERE NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'enrique') \gexec
SELECT format('ALTER USER %I WITH PASSWORD %L', 'enrique', :'enrique_pass') \gexec

-- rol que usa el backend (APP_DB_USER)
-- va al final para que su contraseña gane si coincide con un rol personal
SELECT format('CREATE USER %I', :'app_user') WHERE NOT EXISTS (SELECT FROM pg_roles WHERE rolname = :'app_user') \gexec
SELECT format('ALTER USER %I WITH PASSWORD %L', :'app_user', :'app_pass') \gexec

-- categorías de cliente (el registro asigna 'regular')
INSERT INTO categoria_cliente VALUES ('regular'), ('frecuente') ON CONFLICT DO NOTHING;

-- permisos
GRANT CONNECT ON DATABASE :"db_name" TO :"app_user", jason, juangonz, juandi, enrique;
GRANT USAGE ON SCHEMA public TO :"app_user", jason, juangonz, juandi, enrique;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO :"app_user", jason, juangonz, juandi, enrique;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO :"app_user", jason, juangonz, juandi, enrique;
