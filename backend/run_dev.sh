#!/bin/sh
cd "/home/balboa/Proyectos/Blue House/backend"
exec "/home/balboa/Proyectos/Blue House/backend/.venv/bin/uvicorn" app.main:app --host 0.0.0.0 --port 8000
