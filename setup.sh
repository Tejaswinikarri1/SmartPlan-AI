#!/usr/bin/env bash
# SmartPlan Quick Setup Script
# Usage: bash setup.sh

set -e

echo ""
echo "╔════════════════════════════════════════╗"
echo "║   SmartPlan — Quick Setup              ║"
echo "╚════════════════════════════════════════╝"
echo ""

# Check Node.js
if ! command -v node &>/dev/null; then
  echo "❌ Node.js not found. Install Node.js 18+ from https://nodejs.org"
  exit 1
fi
echo "✅ Node.js $(node -v)"

# Check PostgreSQL
if ! command -v psql &>/dev/null; then
  echo "⚠️  psql not found. Install PostgreSQL 15+ or use Docker (docker-compose up)"
fi

# Copy .env
if [ ! -f .env ]; then
  cp .env.example .env
  echo "📄 Created .env from .env.example — edit it with your values"
else
  echo "📄 .env already exists"
fi

# Install dependencies
echo ""
echo "📦 Installing dependencies..."
cd backend  && npm install && cd ..
cd frontend && npm install && cd ..

echo ""
echo "╔════════════════════════════════════════╗"
echo "║   Setup Complete!                      ║"
echo "╚════════════════════════════════════════╝"
echo ""
echo "Next steps:"
echo "  1. Edit .env with your ANTHROPIC_API_KEY, DB credentials, and SMTP settings"
echo "  2. Run database setup:"
echo "     psql -U postgres -c \"CREATE USER smartplan_user WITH PASSWORD 'yourpassword';\""
echo "     psql -U postgres -c \"CREATE DATABASE smartplan_db OWNER smartplan_user;\""
echo "     psql -U smartplan_user -d smartplan_db -f database/init.sql"
echo "     psql -U smartplan_user -d smartplan_db -f database/seed.sql  # optional demo data"
echo ""
echo "  3. Start the app:"
echo "     npm run dev"
echo ""
echo "  OR with Docker:"
echo "     docker-compose up"
echo ""
echo "  Frontend → http://localhost:5173"
echo "  Backend  → http://localhost:4000"
echo ""
