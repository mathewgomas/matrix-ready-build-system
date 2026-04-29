FROM python:3.12

ENV PYTHONUNBUFFERED=1
WORKDIR /app

# System deps: SSL + Postgres
RUN apt-get update && apt-get install -y \
    ca-certificates \
    gcc \
    libpq-dev \
 && update-ca-certificates \
 && rm -rf /var/lib/apt/lists/*

# Python deps (baked into image – NO runtime installs)
COPY requirements.txt .
RUN pip install --no-cache-dir --timeout=120 -r requirements.txt

# App code
COPY . /app
CMD ["gunicorn", "backend.backend.wsgi:application", "--bind", "0.0.0.0:8000"]# test
