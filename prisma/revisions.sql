-- Version history for site content.
--
-- Every insert, update and delete on the content tables stores a full copy of
-- the row in "Revision", so the highest version of a row is always its current
-- state. Because this runs inside Postgres it also catches writes made with
-- psql, not only writes made by the app.
--
-- Apply it by hand with `npm run db:deploy` (which runs `prisma db push` and
-- then this file) whenever the schema or this file changes. Deploys do not run
-- it. It is safe to run any number of times.
--
-- Useful queries:
--   History of one page:
--     SELECT version, operation, "createdAt" FROM "Revision"
--     WHERE "tableName" = 'Mineral' AND "rowId" = '<id>' ORDER BY version;
--   Bring back an old version (this itself becomes a new version):
--     SELECT restore_revision(<Revision.id>);

-- Runs after each row change. Arguments:
--   TG_ARGV[0]  seconds within which repeated updates fold into one version
--               (0 = every write is its own version)
--   TG_ARGV[1+] key columns, for tables without an "id" column
CREATE OR REPLACE FUNCTION record_revision() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
  row_data   jsonb;
  row_key    text;
  op         text := TG_OP;
  fold_secs  int := TG_ARGV[0]::int;
  last       "Revision"%ROWTYPE;
  now_utc    timestamp(3) := (clock_timestamp() AT TIME ZONE 'UTC');
  i          int;
BEGIN
  IF TG_OP = 'DELETE' THEN
    row_data := to_jsonb(OLD);
  ELSE
    row_data := to_jsonb(NEW);
  END IF;

  IF TG_NARGS > 1 THEN
    FOR i IN 1 .. TG_NARGS - 1 LOOP
      row_key := concat_ws(':', row_key, row_data ->> TG_ARGV[i]);
    END LOOP;
  ELSE
    row_key := row_data ->> 'id';
  END IF;

  -- restore_revision() sets this so its write is labelled as a restore.
  IF current_setting('revisions.restoring', true) = 'on' AND TG_OP <> 'DELETE' THEN
    op := 'RESTORE';
  END IF;

  SELECT * INTO last FROM "Revision"
  WHERE "tableName" = TG_TABLE_NAME AND "rowId" = row_key
  ORDER BY version DESC LIMIT 1;

  IF FOUND AND TG_OP = 'UPDATE' AND last.operation <> 'DELETE' THEN
    -- Nothing but the timestamp changed: not a new version.
    IF (row_data - 'updatedAt') = (last.data - 'updatedAt') THEN
      RETURN NULL;
    END IF;
    -- Editor autosave: fold a burst of quick updates into one version, but
    -- start a fresh one after a pause or once the burst is 10 minutes old.
    IF fold_secs > 0 AND op = 'UPDATE' AND last.operation = 'UPDATE'
       AND last."updatedAt" > now_utc - make_interval(secs => fold_secs)
       AND last."createdAt" > now_utc - interval '10 minutes' THEN
      UPDATE "Revision" SET data = row_data, "updatedAt" = now_utc WHERE id = last.id;
      RETURN NULL;
    END IF;
  END IF;

  INSERT INTO "Revision" ("tableName", "rowId", version, operation, data, "createdAt", "updatedAt")
  VALUES (TG_TABLE_NAME, row_key, COALESCE(last.version, 0) + 1, op, row_data, now_utc, now_utc);
  RETURN NULL;
END;
$$;

-- Writes a stored version back to its table and returns the new version
-- number. Works for the content tables (those with an "id" column). Restoring
-- the version before a delete re-creates the row. Links to other rows
-- (mineral-locality, photo-mineral) are not restored with it.
-- Note: the site caches pages, so a restored page shows after the cache
-- refreshes or the next deploy.
CREATE OR REPLACE FUNCTION restore_revision(revision_id int) RETURNS int
LANGUAGE plpgsql AS $$
DECLARE
  rev        "Revision"%ROWTYPE;
  row_data   jsonb;
  cols       text;
  assigns    text;
  new_version int;
BEGIN
  SELECT * INTO rev FROM "Revision" WHERE id = revision_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Revision % does not exist', revision_id;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = current_schema() AND table_name = rev."tableName" AND column_name = 'id'
  ) THEN
    RAISE EXCEPTION 'restore_revision only handles content tables, not link table "%"', rev."tableName";
  END IF;

  row_data := rev.data;
  IF row_data ? 'updatedAt' THEN
    row_data := row_data || jsonb_build_object('updatedAt', clock_timestamp() AT TIME ZONE 'UTC');
  END IF;

  -- Only columns that still exist and were part of the stored version.
  SELECT string_agg(format('%I', column_name), ', '),
         string_agg(format('%I = EXCLUDED.%I', column_name, column_name), ', ')
           FILTER (WHERE column_name <> 'id')
  INTO cols, assigns
  FROM information_schema.columns
  WHERE table_schema = current_schema() AND table_name = rev."tableName"
    AND is_generated = 'NEVER' AND row_data ? column_name;

  PERFORM set_config('revisions.restoring', 'on', true);
  EXECUTE format(
    'INSERT INTO %I (%s) SELECT %s FROM jsonb_populate_record(NULL::%I, $1) '
    'ON CONFLICT (id) DO UPDATE SET %s',
    rev."tableName", cols, cols, rev."tableName", assigns
  ) USING row_data;
  PERFORM set_config('revisions.restoring', 'off', true);

  SELECT max(version) INTO new_version FROM "Revision"
  WHERE "tableName" = rev."tableName" AND "rowId" = rev."rowId";
  RETURN new_version;
END;
$$;

-- Install the triggers and give every existing row a first version.
DO $$
DECLARE
  t record;
  key_args text;
  key_expr text;
BEGIN
  FOR t IN
    SELECT * FROM (VALUES
      -- table,               fold seconds, key columns (empty = "id")
      ('Mineral',             0,  ARRAY[]::text[]),
      ('Locality',            0,  ARRAY[]::text[]),
      ('Photo',               0,  ARRAY[]::text[]),
      ('Post',                90, ARRAY[]::text[]),
      ('PhotoOnMineral',      0,  ARRAY['mineralId', 'photoId']),
      ('_LocalityToMineral',  0,  ARRAY['A', 'B']),
      ('_MineralAssociates',  0,  ARRAY['A', 'B'])
    ) AS v(name, fold_secs, key_cols)
  LOOP
    IF to_regclass(format('%I', t.name)) IS NULL THEN
      RAISE NOTICE 'revisions: table "%" not found, skipped', t.name;
      CONTINUE;
    END IF;

    SELECT COALESCE(string_agg(format(', %L', k), ''), ''),
           COALESCE(string_agg(format('(to_jsonb(r) ->> %L)', k), ', '), '')
    INTO key_args, key_expr
    FROM unnest(t.key_cols) AS k;

    IF key_expr = '' THEN
      key_expr := '(to_jsonb(r) ->> ''id'')';
    ELSE
      key_expr := format('concat_ws('':'', %s)', key_expr);
    END IF;

    EXECUTE format('DROP TRIGGER IF EXISTS record_revision ON %I', t.name);
    EXECUTE format(
      'CREATE TRIGGER record_revision AFTER INSERT OR UPDATE OR DELETE ON %I '
      'FOR EACH ROW EXECUTE FUNCTION record_revision(%L%s)',
      t.name, t.fold_secs, key_args
    );

    EXECUTE format(
      'INSERT INTO "Revision" ("tableName", "rowId", version, operation, data, "createdAt", "updatedAt") '
      'SELECT %L, %s, 1, ''BACKFILL'', to_jsonb(r), now() AT TIME ZONE ''UTC'', now() AT TIME ZONE ''UTC'' '
      'FROM %I r '
      'WHERE NOT EXISTS (SELECT 1 FROM "Revision" v WHERE v."tableName" = %L AND v."rowId" = %s)',
      t.name, key_expr, t.name, t.name, key_expr
    );
  END LOOP;
END;
$$;
