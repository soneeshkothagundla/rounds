FROM python:3.12-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

ENV PYTHONPATH=/app/src
ENV ROUNDS_USE_MOCK=true
ENV ROUNDS_HOST=0.0.0.0
ENV ROUNDS_PORT=8787

EXPOSE 8787

CMD ["python", "-m", "backend"]