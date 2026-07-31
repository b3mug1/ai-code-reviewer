.PHONY: help build up down restart logs clean test migrate

help:
	@echo "AI Code Reviewer — Commands"
	@echo "  make build    — Build Docker images"
	@echo "  make up       — Start all services in background"
	@echo "  make down     — Stop all services"
	@echo "  make restart  — Restart all services"
	@echo "  make logs     — Tail container logs"
	@echo "  make test     — Run backend tests"
	@echo "  make migrate  — Run database migrations"
	@echo "  make clean    — Remove temp files and volumes"

build:
	docker compose build

up:
	docker compose up -d

down:
	docker compose down

restart:
	docker compose restart

logs:
	docker compose logs -f

test:
	cd backend && pytest tests/ -v

migrate:
	cd backend && alembic upgrade head

clean:
	docker compose down -v
	rm -rf backend/app/uploads/* backend/app/reports/* backend/app/temp/*
