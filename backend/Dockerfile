FROM python:3.11-slim

WORKDIR /app

# Install system dependencies (build-essential for compiling spaCy if needed, though prebuilt wheels are common)
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
RUN python -m spacy download en_core_web_sm

COPY . .

# Run model training and database seeding during building phase
RUN python train_model.py && python evaluate_model.py && python seed.py

EXPOSE 8000

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
