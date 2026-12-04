FROM python:3.10-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

# Hugging Face Spaces uses user id 1000 and port 7860
RUN useradd -m -u 1000 user
USER user

EXPOSE 7860

CMD ["python", "app.py"]
