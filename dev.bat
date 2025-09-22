@echo off
REM Development helper script for Employee Performance Monitoring Platform (Windows)
REM Usage: dev.bat [command]

setlocal enabledelayedexpansion

REM Check if Docker is running
docker info >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Docker is not running. Please start Docker first.
    exit /b 1
)

if "%1"=="" goto help
if "%1"=="setup" goto setup
if "%1"=="up" goto up
if "%1"=="down" goto down
if "%1"=="restart" goto restart
if "%1"=="logs" goto logs
if "%1"=="test" goto test
if "%1"=="db" goto db
if "%1"=="status" goto status
if "%1"=="clean" goto clean
if "%1"=="help" goto help
goto unknown

:setup
echo [INFO] Setting up development environment...
if not exist ".env" (
    echo [INFO] Creating .env file from template...
    copy .env.example .env
    echo [WARNING] Please review and update .env file with your configuration
)
if not exist "logs" mkdir logs
if not exist "uploads" mkdir uploads
if not exist "reports" mkdir reports
echo [SUCCESS] Environment setup complete!
goto end

:up
echo [INFO] Starting all services...
docker-compose up -d
echo [INFO] Waiting for services to be ready...
timeout /t 10 /nobreak >nul
echo [SUCCESS] Services started! Access points:
echo   - Frontend: http://localhost:3000
echo   - Backend API: http://localhost:8000
echo   - API Docs: http://localhost:8000/docs
echo   - Grafana: http://localhost:3001 (admin/admin)
echo   - MinIO Console: http://localhost:9001 (minioadmin/minioadmin)
echo   - Prometheus: http://localhost:9090
goto end

:down
echo [INFO] Stopping all services...
docker-compose down
echo [SUCCESS] All services stopped
goto end

:restart
call :down
call :up
goto end

:logs
if "%2"=="" (
    docker-compose logs -f
) else (
    docker-compose logs -f %2
)
goto end

:test
echo [INFO] Running tests...
echo [INFO] Running backend tests...
docker-compose exec backend pytest --cov=app --cov-report=html --cov-report=term
echo [SUCCESS] Tests completed!
goto end

:db
if "%2"=="migrate" (
    echo [INFO] Running database migrations...
    docker-compose exec backend alembic upgrade head
    echo [SUCCESS] Migrations completed!
) else if "%2"=="reset" (
    echo [WARNING] This will destroy all data! Are you sure? (y/N)
    set /p response=
    if /i "!response!"=="y" (
        echo [INFO] Resetting database...
        docker-compose down -v
        docker-compose up -d postgres redis minio
        timeout /t 5 /nobreak >nul
        docker-compose exec backend alembic upgrade head
        echo [SUCCESS] Database reset completed!
    ) else (
        echo [INFO] Database reset cancelled
    )
) else if "%2"=="backup" (
    echo [INFO] Creating database backup...
    for /f "tokens=1-4 delims=/ " %%a in ('date /t') do set mydate=%%c%%a%%b
    for /f "tokens=1-2 delims=: " %%a in ('time /t') do set mytime=%%a%%b
    docker-compose exec postgres pg_dump -U perfuser perfdb > backup_!mydate!_!mytime!.sql
    echo [SUCCESS] Backup created: backup_!mydate!_!mytime!.sql
) else if "%2"=="shell" (
    echo [INFO] Opening database shell...
    docker-compose exec postgres psql -U perfuser -d perfdb
) else (
    echo Database commands:
    echo   migrate - Run database migrations
    echo   reset   - Reset database (destroys all data)
    echo   backup  - Create database backup
    echo   shell   - Open database shell
)
goto end

:status
echo [INFO] Service Status:
docker-compose ps
goto end

:clean
echo [INFO] Cleaning up...
docker-compose down -v --remove-orphans
docker system prune -f
echo [SUCCESS] Cleanup completed!
goto end

:help
echo Employee Performance Monitoring Platform - Development Helper
echo.
echo Usage: dev.bat [command]
echo.
echo Commands:
echo   setup     - Setup development environment
echo   up        - Start all services
echo   down      - Stop all services
echo   restart   - Restart all services
echo   logs      - View logs (optional: specify service name)
echo   test      - Run all tests
echo   db        - Database operations (migrate^|reset^|backup^|shell)
echo   status    - Show service status
echo   clean     - Clean up containers and volumes
echo   help      - Show this help message
echo.
echo Examples:
echo   dev.bat up
echo   dev.bat logs backend
echo   dev.bat db migrate
echo   dev.bat test
goto end

:unknown
echo [ERROR] Unknown command: %1
call :help
exit /b 1

:end
