\set ON_ERROR_STOP 1

\ir users.sql
\ir costa_rica_toponymy.sql

-- products.sql overwrites the catalog, so it only runs on an empty database
SELECT count(*) = 0 AS empty_catalog FROM producto \gset
\if :empty_catalog
  \ir products.sql
\endif
