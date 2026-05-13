#!/usr/bin/env bash

set -e

ROOT_DIR="$(pwd)"
DOCS_DIR="$ROOT_DIR/docs"

echo "Creating docs structure in: $DOCS_DIR"

create_file() {
  local file="$1"
  local content="$2"

  if [ -f "$file" ]; then
    echo "✔ Skipping existing file: $file"
  else
    mkdir -p "$(dirname "$file")"
    printf "%s\n" "$content" > "$file"
    echo "📝 Created: $file"
  fi
}

mkdir -p \
  docs/architecture \
  docs/adr \
  docs/setup \
  docs/apps \
  docs/api \
  docs/operations \
  docs/security

create_file docs/README.md \
"# Backend Documentation

This directory contains technical documentation for the Django backend."

create_file docs/architecture/overview.md \
"# Architecture Overview

Django acts as the control plane."

create_file docs/architecture/system-context.md \
"# System Context"

create_file docs/architecture/auth-boundaries.md \
"# Auth Boundaries"

create_file docs/architecture/data-ownership.md \
"# Data Ownership"

create_file docs/adr/template.md \
"# ADR Template"

create_file docs/adr/0001-system-authority.md \
"# ADR 0001: System Authority"

create_file docs/setup/local-development.md \
"# Local Development"

create_file docs/setup/settings-layout.md \
"# Settings Layout"

create_file docs/setup/environment-variables.md \
"# Environment Variables"

create_file docs/apps/accounts.md \
"# Accounts App"

create_file docs/apps/roles.md \
"# Roles App"

create_file docs/apps/audits.md \
"# Audits App"

create_file docs/apps/workflows.md \
"# Workflows App"

create_file docs/apps/internal_api.md \
"# Internal API App"

create_file docs/api/internal-auth.md \
"# Internal Auth"

create_file docs/api/internal-endpoints.md \
"# Internal Endpoints"

create_file docs/api/error-handling.md \
"# Error Handling"

create_file docs/operations/migrations.md \
"# Migrations"

create_file docs/operations/admin-operations.md \
"# Admin Operations"

create_file docs/operations/background-jobs.md \
"# Background Jobs"

create_file docs/security/authentication.md \
"# Authentication Security"

create_file docs/security/authorization.md \
"# Authorization"

create_file docs/security/audit-logging.md \
"# Audit Logging"

create_file docs/glossary.md \
"# Glossary"

echo "✅ Docs structure created successfully."

