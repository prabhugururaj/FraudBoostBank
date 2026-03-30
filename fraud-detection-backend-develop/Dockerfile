FROM python:3.12.9-alpine

ENV PYTHONDONTWRITEBYTECODE 1
ENV PYTHONUNBUFFERED 1

RUN mkdir /app
WORKDIR /app

COPY . /backend

RUN apk update \
    && apk add --virtual build-deps gcc python3-dev musl-dev postgresql-dev \
    && apk add jpeg-dev zlib-dev libjpeg libffi-dev linux-headers postgresql-client \
    && pip install --upgrade pip \
    && apk del build-deps

RUN pip install poetry

COPY . /app

COPY pyproject.toml poetry.lock ./
RUN poetry install --no-root

EXPOSE 8000

CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
