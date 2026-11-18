FROM python:3.13-slim-bookworm
WORKDIR /app
COPY gen.py /tmp/gen.py
RUN python3 /tmp/gen.py && rm /tmp/gen.py && mkdir -p /app/protected && echo "do not touch" > /app/protected/README
