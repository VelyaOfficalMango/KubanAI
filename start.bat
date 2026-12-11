@echo off
rem Kuban AI - zapusk lokalnogo klienta Ollama (Windows)
cd /d "%~dp0"

echo [Kuban AI] Ustanovka zavisimostey...
python -m pip install -r requirements.txt

echo [Kuban AI] Zapusk: http://127.0.0.1:5000
python app.py
pause
