#!/bin/bash
set -e

cd ~/maxan-auth

echo "== Pulling latest code =="
git pull origin main

echo "== Creating shared network (if not exists) =="
docker network create maxan_shared 2>/dev/null || true

echo "== Building and starting services =="
docker compose -f docker-compose.prod.yml --env-file .env.prod up -d --build

echo "== Cleaning up old images =="
docker image prune -f

echo "== Status =="
docker ps --filter "name=maxan-auth"

echo ""
echo "Deploy completado: $(date)"
