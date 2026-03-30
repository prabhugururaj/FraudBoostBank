#!/bin/bash

set -e

echo "Fraud AI PoC"
echo "=================================="

# 1. Run Docker compose
echo "Run Docker Compose Python PostgreSQL"
docker compose up -d

echo "App started"
echo "PostgreSQL started!"


# 2. Running database migrations
echo "Running database migrations..."
make db_migrate
echo "Migration completed!"

# 3. Create an initial administrator account
echo "Create an initial administrator account..."
docker exec fraud-poc-api poetry run python src/scripts/init_admin.py
echo "Administration account was created completely!"
