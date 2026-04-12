@echo off
echo ========================================
echo    LOCK IN - Iniciando...
echo ========================================
echo.

python --version >nul 2>&1
if %ERRORLEVEL% neq 0 (
    echo [ERROR] Python no esta instalado o no esta en el PATH.
    pause
    exit /b 1
)

cd /d "%~dp0"

if not exist "venv" (
    echo Creando entorno virtual...
    python -m venv venv
)

echo Instalando dependencias...
call venv\Scripts\activate.bat
pip install -r requirements.txt --quiet

if not exist "data" mkdir data

if not exist "frontend\dist" (
    echo Buildeando frontend...
    cd frontend
    call npm install --silent
    call npm run build
    cd ..
)

echo.
echo Iniciando servidor en http://localhost:8000
echo Desde el celu: http://TU-IP-LOCAL:8000
echo.
start "" cmd /c "timeout /t 3 /nobreak >nul && start http://localhost:8000"
python -m uvicorn backend.main:app --host 0.0.0.0 --port 8000 --reload
