#!/bin/sh
# Runs the migration and attack-style RLS tests against a local Postgres.
# PGHOST/PGPORT/PGUSER select the server; the "rt_test" database is recreated each run.
set -e
cd "$(dirname "$0")/.."
psql -q -c "drop database if exists rt_test" -c "create database rt_test"
psql -d rt_test -v ON_ERROR_STOP=1 -q -f tests/00_supabase_stub.sql -f migrations/0001_init.sql -f tests/10_policies_test.sql 2>&1 | grep -E "PASS|FAIL|ERROR"
