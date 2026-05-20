FROM python:3.11-slim

WORKDIR /workspace

# Install dependencies
COPY backend/requirements.txt /workspace/backend/requirements.txt
RUN pip install --no-cache-dir -r /workspace/backend/requirements.txt

# Copy backend and frontend source files
COPY backend/app /workspace/backend/app
COPY frontend /workspace/frontend

WORKDIR /workspace/backend

# Expose port (Railway will override this with $PORT env var)
EXPOSE 8080

# Run uvicorn using shell form to expand the dynamic PORT environment variable on Railway
CMD uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8080}
