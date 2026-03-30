db_migrate:
	docker exec -it fraud-poc-api poetry run alembic upgrade head

db_downgrade:
	docker exec -it fraud-poc-api poetry run alembic downgrade "-$(steps)"

db_create_migration:
	docker exec -it fraud-poc-api poetry run alembic revision --autogenerate -m "$(name)"

api_log:
	docker logs --follow -n 100 fraud-poc-api

docker_start:
	docker compose start

docker_stop:
	docker compose stop

docker_up:
	docker compose up -d

docker_build:
	sudo rm -rf ./postgres-data && docker-compose build

docker_reup:
	docker compose down && docker compose up -d