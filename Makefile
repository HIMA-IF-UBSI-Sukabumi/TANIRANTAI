#!make
-include .env

DOCKER_NAME ?= local-tanirantai
DB_USERNAME ?= tanirantai_user
DB_DATABASE ?= tanirantai

export UID := $(shell id -u)
export GID := $(shell id -g)

COMPOSE := docker compose -f docker-compose.local.yaml -p $(DOCKER_NAME)

.PHONY: setup ps serve up down db-up db-down migrate db-fresh shell db-cli schedule-run logs

setup:
	cp -n .env.example .env || true
	$(COMPOSE) up -d --build
	$(COMPOSE) exec web composer install --no-interaction --prefer-dist
	$(COMPOSE) exec web npm install
	$(COMPOSE) exec web php artisan key:generate
	$(COMPOSE) exec web php artisan storage:link || true
	$(COMPOSE) exec web php artisan migrate --seed

ps:
	$(COMPOSE) ps

serve: up

up:
	$(COMPOSE) up -d
	$(COMPOSE) exec -d web npm run dev -- --host
	@echo "============================================"
	@echo " TaniRantai Local Environment Ready"
	@echo " App:     http://localhost:8000"
	@echo " Adminer: http://localhost:8080"
	@echo "============================================"

down:
	$(COMPOSE) down

db-up:
	$(COMPOSE) up -d postgres adminer

db-down:
	$(COMPOSE) stop postgres adminer

migrate:
	$(COMPOSE) exec web php artisan migrate

db-fresh:
	$(COMPOSE) exec web sh -c "php artisan migrate:fresh --force && php artisan optimize:clear && php artisan db:seed --force"

shell:
	$(COMPOSE) exec -it web sh

db-cli:
	$(COMPOSE) exec -it postgres psql -U $(DB_USERNAME) -d $(DB_DATABASE)

schedule-run:
	$(COMPOSE) exec web php artisan schedule:run

logs:
	$(COMPOSE) logs -f
