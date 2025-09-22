#!/bin/bash

# Development helper script for Employee Performance Monitoring Platform
# Usage: ./dev.sh [command]

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Print colored output
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if Docker is running
check_docker() {
    if ! docker info > /dev/null 2>&1; then
        print_error "Docker is not running. Please start Docker first."
        exit 1
    fi
}

# Setup environment
setup() {
    print_status "Setting up development environment..."
    
    if [ ! -f ".env" ]; then
        print_status "Creating .env file from template..."
        cp .env.example .env
        print_warning "Please review and update .env file with your configuration"
    fi
    
    print_status "Creating necessary directories..."
    mkdir -p logs
    mkdir -p uploads
    mkdir -p reports
    
    print_success "Environment setup complete!"
}

# Start all services
up() {
    check_docker
    print_status "Starting all services..."
    docker-compose up -d
    
    print_status "Waiting for services to be ready..."
    sleep 10
    
    # Check service health
    print_status "Checking service health..."
    
    # Check PostgreSQL
    if docker-compose exec -T postgres pg_isready -U perfuser -d perfdb > /dev/null 2>&1; then
        print_success "PostgreSQL is ready"
    else
        print_warning "PostgreSQL is not ready yet"
    fi
    
    # Check Redis
    if docker-compose exec -T redis redis-cli ping > /dev/null 2>&1; then
        print_success "Redis is ready"
    else
        print_warning "Redis is not ready yet"
    fi
    
    print_success "Services started! Access points:"
    echo "  - Frontend: http://localhost:3000"
    echo "  - Backend API: http://localhost:8000"
    echo "  - API Docs: http://localhost:8000/docs"
    echo "  - Grafana: http://localhost:3001 (admin/admin)"
    echo "  - MinIO Console: http://localhost:9001 (minioadmin/minioadmin)"
    echo "  - Prometheus: http://localhost:9090"
}

# Stop all services
down() {
    print_status "Stopping all services..."
    docker-compose down
    print_success "All services stopped"
}

# Restart services
restart() {
    down
    up
}

# View logs
logs() {
    service=${2:-""}
    if [ -n "$service" ]; then
        docker-compose logs -f "$service"
    else
        docker-compose logs -f
    fi
}

# Run tests
test() {
    print_status "Running tests..."
    
    # Backend tests
    print_status "Running backend tests..."
    docker-compose exec backend pytest --cov=app --cov-report=html --cov-report=term
    
    # Frontend tests (when implemented)
    # print_status "Running frontend tests..."
    # docker-compose exec frontend npm test
    
    print_success "Tests completed!"
}

# Database operations
db() {
    case $2 in
        "migrate")
            print_status "Running database migrations..."
            docker-compose exec backend alembic upgrade head
            print_success "Migrations completed!"
            ;;
        "reset")
            print_warning "This will destroy all data! Are you sure? (y/N)"
            read -r response
            if [[ "$response" =~ ^([yY][eE][sS]|[yY])$ ]]; then
                print_status "Resetting database..."
                docker-compose down -v
                docker-compose up -d postgres redis minio
                sleep 5
                docker-compose exec backend alembic upgrade head
                print_success "Database reset completed!"
            else
                print_status "Database reset cancelled"
            fi
            ;;
        "backup")
            print_status "Creating database backup..."
            timestamp=$(date +%Y%m%d_%H%M%S)
            docker-compose exec postgres pg_dump -U perfuser perfdb > "backup_${timestamp}.sql"
            print_success "Backup created: backup_${timestamp}.sql"
            ;;
        "shell")
            print_status "Opening database shell..."
            docker-compose exec postgres psql -U perfuser -d perfdb
            ;;
        *)
            echo "Database commands:"
            echo "  migrate - Run database migrations"
            echo "  reset   - Reset database (destroys all data)"
            echo "  backup  - Create database backup"
            echo "  shell   - Open database shell"
            ;;
    esac
}

# Clean up
clean() {
    print_status "Cleaning up..."
    docker-compose down -v --remove-orphans
    docker system prune -f
    print_success "Cleanup completed!"
}

# Show status
status() {
    print_status "Service Status:"
    docker-compose ps
}

# Show help
help() {
    echo "Employee Performance Monitoring Platform - Development Helper"
    echo ""
    echo "Usage: ./dev.sh [command]"
    echo ""
    echo "Commands:"
    echo "  setup     - Setup development environment"
    echo "  up        - Start all services"
    echo "  down      - Stop all services"
    echo "  restart   - Restart all services"
    echo "  logs      - View logs (optional: specify service name)"
    echo "  test      - Run all tests"
    echo "  db        - Database operations (migrate|reset|backup|shell)"
    echo "  status    - Show service status"
    echo "  clean     - Clean up containers and volumes"
    echo "  help      - Show this help message"
    echo ""
    echo "Examples:"
    echo "  ./dev.sh up"
    echo "  ./dev.sh logs backend"
    echo "  ./dev.sh db migrate"
    echo "  ./dev.sh test"
}

# Main command dispatcher
case $1 in
    "setup")
        setup
        ;;
    "up")
        up
        ;;
    "down")
        down
        ;;
    "restart")
        restart
        ;;
    "logs")
        logs "$@"
        ;;
    "test")
        test
        ;;
    "db")
        db "$@"
        ;;
    "status")
        status
        ;;
    "clean")
        clean
        ;;
    "help"|"--help"|"-h")
        help
        ;;
    *)
        if [ -z "$1" ]; then
            help
        else
            print_error "Unknown command: $1"
            help
            exit 1
        fi
        ;;
esac
