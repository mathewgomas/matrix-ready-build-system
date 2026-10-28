COMPOSE_FILE := compose.dev.yml
SHELL := /bin/bash

# Target to create or sync UID/GID in .env
.env.sync:
	@touch .env
	@grep -q '^LOCAL_UID=' .env && sed -i 's/^LOCAL_UID=.*/LOCAL_UID=$(shell id -u)/' .env || echo "LOCAL_UID=$(shell id -u)" >> .env
	@grep -q '^LOCAL_GID=' .env && sed -i 's/^LOCAL_GID=.*/LOCAL_GID=$(shell id -g)/' .env || echo "LOCAL_GID=$(shell id -g)" >> .env

.PHONY: dev
dev: .env.sync
	docker compose -f $(COMPOSE_FILE) up

.PHONY: down
down: .env.sync
	docker compose -f $(COMPOSE_FILE) down

.PHONY: install
install: .env.sync
	docker compose -f $(COMPOSE_FILE) run --rm \
		-e NODE_OPTIONS="--dns-result-order=ipv4first" \
		app pnpm install \
		--registry=https://registry.npmjs.org/ \
		--fetch-timeout=600000 \
		--fetch-retries=5 \
		--no-frozen-lockfile

.PHONY: shell
shell: .env.sync
	docker compose -f $(COMPOSE_FILE) run --rm --entrypoint /bin/sh app
