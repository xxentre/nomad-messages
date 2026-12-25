FROM python:3.12-slim
ENV PYTHONUNBUFFERED=1 DEVICE=/dev/meshradio PORT=4403
WORKDIR /srv/nomad-mesh-bridge
COPY bridge.py ./
EXPOSE 4403
CMD ["python3", "/srv/nomad-mesh-bridge/bridge.py"]
