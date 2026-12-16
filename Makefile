#!make
-include .env

DB_USERNAME ?= tanirantai_user
DB_DATABASE ?= tanirantai

ifeq ($(strip $(APP_ENV)),production)
	COMPOSE_FILE := docker-compose.production.yaml
	APP_CONTAINER := fpm
	DOCKER_NAME ?= prod-tanirantai
else
	COMPOSE_FILE := docker-compose.local.yaml
	APP_CONTAINER := web
	DOCKER_NAME ?= local-tanirantai
endif

export UID := $(shell id -u)
export GID := $(shell id -g)

COMPOSE := docker compose -f $(COMPOSE_FILE) -p $(DOCKER_NAME)

.PHONY: setup ps serve up down db-up db-down migrate db-fresh shell db-cli schedule-run logs

setup:
	cp -n .env.example .env || true
	$(COMPOSE) up -d --build
ifeq ($(strip $(APP_ENV)),production)
	$(COMPOSE) exec $(APP_CONTAINER) composer install --no-dev --no-interaction --prefer-dist --optimize-autoloader
	$(COMPOSE) exec $(APP_CONTAINER) php artisan key:generate --force
	$(COMPOSE) exec $(APP_CONTAINER) php artisan storage:link || true
	$(COMPOSE) exec $(APP_CONTAINER) php artisan migrate --force
	$(COMPOSE) exec $(APP_CONTAINER) php artisan optimize
else
	$(COMPOSE) exec $(APP_CONTAINER) composer install --no-interaction --prefer-dist
	$(COMPOSE) exec $(APP_CONTAINER) npm install
	$(COMPOSE) exec $(APP_CONTAINER) php artisan key:generate
	$(COMPOSE) exec $(APP_CONTAINER) php artisan storage:link || true
	$(COMPOSE) exec $(APP_CONTAINER) php artisan migrate --seed
endif

ps:
	$(COMPOSE) ps

serve: up

up:
	$(COMPOSE) up -d
ifeq ($(strip $(APP_ENV)),production)
	@echo "============================================"
	@echo " TaniRantai Production Environment Ready"
	@echo " App:     http://localhost:8000"
	@echo "============================================"
else
	$(COMPOSE) exec -d $(APP_CONTAINER) npm run dev -- --host
	@echo "============================================"
	@echo " TaniRantai Local Environment Ready"
	@echo " App:     http://localhost:8000"
	@echo " Adminer: http://localhost:8080"
	@echo "============================================"
endif

down:
	$(COMPOSE) down

db-up:
ifeq ($(strip $(APP_ENV)),production)
	$(COMPOSE) up -d postgres redis
else
	$(COMPOSE) up -d postgres adminer
endif

db-down:
ifeq ($(strip $(APP_ENV)),production)
	$(COMPOSE) stop postgres redis
else
	$(COMPOSE) stop postgres adminer
endif

migrate:
	$(COMPOSE) exec $(APP_CONTAINER) php artisan migrate

db-fresh:
	$(COMPOSE) exec $(APP_CONTAINER) sh -c "php artisan migrate:fresh --force && php artisan optimize:clear && php artisan db:seed --force"

shell:
	$(COMPOSE) exec -it $(APP_CONTAINER) sh

db-cli:
	$(COMPOSE) exec -it postgres psql -U $(DB_USERNAME) -d $(DB_DATABASE)

schedule-run:
	$(COMPOSE) exec $(APP_CONTAINER) php artisan schedule:run

logs:
	$(COMPOSE) logs -f
