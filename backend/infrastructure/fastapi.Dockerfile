FROM python:3.11-slim

WORKDIR /app

# Install dependencies
COPY fastapi_app/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy FastAPI app
COPY fastapi_app /app

EXPOSE 8001

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8001"]
