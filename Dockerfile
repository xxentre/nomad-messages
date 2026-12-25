FROM python:3.12-slim
ENV PYTHONUNBUFFERED=1 PORT=8580 DATA_DIR=/app
WORKDIR /srv/nomad-messages
COPY server.py ./
COPY public ./public
EXPOSE 8580
VOLUME ["/app"]
CMD ["python3", "/srv/nomad-messages/server.py"]
