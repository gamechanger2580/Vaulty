.PHONY: help setup install-backend install-frontend run-backend run-frontend docker-up docker-down clean test

.DEFAULT_GOAL := help

help: ## Show this help message
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "\033[36m%-20s\033[0m %s\n", $$1, $$2}'

setup: install-backend install-frontend ## Install all dependencies

install-backend: ## Install backend dependencies
	cd backend && python -m venv venv && . venv/bin/activate && pip install -r requirements.txt

install-frontend: ## Install frontend dependencies
	cd frontend && npm install

run-backend: ## Start backend server
	cd backend && . venv/bin/activate && uvicorn app.main:app --reload --port 8000

run-frontend: ## Start frontend dev server
	cd frontend && npm run dev

docker-up: ## Start all services with Docker Compose
	docker-compose up --build

docker-down: ## Stop all Docker Compose services
	docker-compose down

docker-up-dev: ## Start all services in development mode
	docker-compose -f docker-compose.dev.yml up --build

docker-down-dev: ## Stop development Docker Compose services
	docker-compose -f docker-compose.dev.yml down

clean: ## Clean generated files
	rm -rf backend/venv backend/__pycache__ backend/alembic/versions/__pycache__
	rm -rf frontend/node_modules frontend/dist