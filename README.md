# Employee Performance Monitoring Platform

**Production-grade Employee Performance Analytics System for Tata Motors**

> **LEGAL NOTICE**: THIS TOOL IS AN ADVISORY/ANALYTICAL SYSTEM. HR and Legal approvals are required before any disciplinary action. The system is configurable and human-in-the-loop is mandatory. Ensure compliance with Indian labour law and Tata Motors internal policies before production rollout.

## Architecture Overview

This system ingests Excel/CSV performance data from HR, computes explainable Performance Index scores (0-100) using configurable rules, and provides dashboards, audit-grade reports, and HR workflow management.

### Tech Stack
- **Backend**: Python 3.11+, FastAPI, SQLAlchemy, Alembic
- **Frontend**: React + TypeScript, Vite, Tailwind CSS
- **Database**: PostgreSQL
- **Storage**: S3-compatible (MinIO for dev)
- **Auth**: OIDC/SAML integration (mock for dev)
- **Containerization**: Docker + Docker Compose
- **Monitoring**: Prometheus + Grafana
- **PDF Generation**: WeasyPrint
- **Testing**: pytest, Playwright

### Key Features
- **Explainable AI**: Rule-based scoring with full audit trail
- **Human-in-Loop**: All recommendations require HR approval
- **RBAC**: Role-based access control (Admin/HR/Manager/Viewer)
- **Audit Trail**: Immutable audit logs for all actions
- **Secure**: TLS, encryption at rest, data minimization
- **Scalable**: Kubernetes-ready with Helm charts

## Quick Start (Development)

### Prerequisites
- Docker & Docker Compose
- Python 3.11+
- Node.js 18+

### Local Development Setup

1. **Clone and setup environment**:
```bash
# Copy environment template
cp .env.example .env

# Start all services
docker-compose up -d

# Setup backend
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt

# Run database migrations
alembic upgrade head

# Start backend (development)
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

# Setup frontend (new terminal)
cd frontend
npm install
npm run dev
```

2. **Access the application**:
- Frontend: http://localhost:3000
- Backend API: http://localhost:8000
- API Documentation: http://localhost:8000/docs
- Grafana: http://localhost:3001 (admin/admin)
- MinIO Console: http://localhost:9001 (minioadmin/minioadmin)

### Test Data Upload

Upload the sample file `sample_data/july_2025.csv` through the web interface or API:

```bash
curl -X POST "http://localhost:8000/api/v1/upload" \
  -H "Content-Type: multipart/form-data" \
  -F "file=@sample_data/july_2025.csv" \
  -F "period=2025-07"
```

## Production Deployment

### Kubernetes Deployment

1. **Setup secrets**:
```bash
kubectl create secret generic app-secrets \
  --from-literal=database-url="postgresql://user:pass@postgres:5432/perfdb" \
  --from-literal=s3-access-key="your-access-key" \
  --from-literal=s3-secret-key="your-secret-key"
```

2. **Deploy with Helm**:
```bash
helm install perf-monitor ./helm/performance-monitor \
  --set image.tag=latest \
  --set ingress.enabled=true \
  --set ingress.host=perf.company.com
```

### Security Configuration

- **TLS**: Configure cert-manager for Let's Encrypt certificates
- **Database Encryption**: Enable PostgreSQL encryption at rest
- **S3 Encryption**: Configure server-side encryption
- **OIDC/SAML**: Configure your identity provider endpoints in environment variables

## API Documentation

The system exposes a RESTful API documented with OpenAPI/Swagger:
- Interactive docs: http://localhost:8000/docs
- OpenAPI spec: http://localhost:8000/openapi.json

### Key Endpoints

- `POST /api/v1/upload` - Upload performance data
- `POST /api/v1/process/{file_id}` - Process uploaded file
- `GET /api/v1/dashboard/summary` - Dashboard data
- `GET /api/v1/employees/{id}/performance` - Employee details
- `GET /api/v1/reports/employee/{id}` - Generate PDF report

## Testing

### Run All Tests
```bash
# Backend tests
cd backend
pytest --cov=app --cov-report=html

# Frontend tests
cd frontend
npm test

# End-to-end tests
npm run test:e2e
```

### Test Coverage Requirements
- Minimum 80% code coverage
- All critical paths must be tested
- Integration tests for upload → process → dashboard flow

## Monitoring & Operations

### Health Checks
- Backend: `GET /health`
- Database: `GET /health/db`
- Storage: `GET /health/storage`

### Metrics
Prometheus metrics available at `/metrics`:
- `performance_files_processed_total`
- `performance_employees_flagged_total`
- `performance_processing_duration_seconds`

### Backup & Recovery
```bash
# Database backup
kubectl exec -it postgres-pod -- pg_dump perfdb > backup.sql

# Restore
kubectl exec -i postgres-pod -- psql perfdb < backup.sql
```

## Data Schema

### Required CSV Columns
- EmployeeID, Name, Role, Department, Period (YYYY-MM)
- HireDate, Salary, WorkDaysExpected, AttendanceDaysPresent
- LateCount, AbsenceUnexcused, LeavesApproved
- ProjectDeliverablesCompleted, ExpectedDeliverables
- QualityIssues, ManagerRemarks, DisciplinaryRemarks
- OvertimeHours, CustomerComplaints, RevenueGenerated, CostCenter

### Performance Index Calculation

The system computes explainable scores based on:
1. **Attendance Score** (25%): Based on attendance vs expected days
2. **Punctuality Score** (15%): Late arrivals and early departures
3. **Output Score** (25%): Deliverables completed vs expected
4. **Quality Score** (20%): Quality issues and customer complaints
5. **Behavior Score** (10%): Manager and disciplinary remarks analysis
6. **Cost Efficiency** (5%): Revenue generated vs cost center allocation

All scores include detailed explanations and matched keywords from remarks.

## Security & Compliance

### Role-Based Access Control
- **Admin**: Full system access, configuration management
- **HR**: Employee data, reports, action approvals
- **Manager**: Department employees only, limited actions
- **Viewer**: Dashboard and reports only, no raw data

### Audit Trail
All actions are logged with:
- User ID and role
- Action performed
- Target employee/record
- Timestamp with correlation ID
- Before/after state changes

### Data Protection
- Encryption at rest and in transit
- Data retention policies (configurable: 30/90/365 days)
- Data minimization principles
- GDPR/privacy compliance ready

## Legal & HR Integration

### Human-in-Loop Workflow
1. System flags at-risk employees based on configurable thresholds
2. Manager must review and add explanation
3. HR must approve before any escalation
4. All termination recommendations require dual approval
5. System generates advisory reports only

### Integration Points for IT Team
- **SSO Integration**: Configure OIDC/SAML endpoints in `backend/app/core/config.py`
- **Email Notifications**: Configure SMTP settings for HR alerts
- **Active Directory**: Map user roles from AD groups
- **Backup Integration**: Configure automated backup to enterprise storage

## Development Guidelines

### Code Quality
- Backend: Black, Ruff, isort formatting
- Frontend: ESLint, Prettier
- TypeScript: Strict mode enabled
- 100% type coverage required

### Contributing
1. Create feature branch from main
2. Implement changes with tests
3. Ensure all tests pass and coverage ≥ 80%
4. Update documentation
5. Submit pull request with clear description

## Troubleshooting

### Common Issues

**Upload fails with validation errors**:
- Check CSV format matches required columns
- Verify date formats (YYYY-MM-DD for dates, YYYY-MM for periods)
- Ensure no duplicate EmployeeIDs in same period

**Performance processing timeout**:
- Check file size (max 10MB recommended)
- Monitor backend logs for processing errors
- Verify database connectivity

**Dashboard not loading**:
- Check backend health endpoint
- Verify database migrations are up to date
- Check browser console for frontend errors

### Support Contacts
- **Technical Issues**: IT Helpdesk
- **HR Process Questions**: HR Operations Team
- **Legal/Compliance**: Legal Department

---

## What I Built and Why

### Major Design Choices

1. **Explainable AI over Black Box**: Used rule-based scoring instead of ML to ensure full transparency and auditability required for HR decisions.

2. **Microservices Architecture**: Separated concerns with dedicated services for API, processing, and frontend to enable independent scaling and deployment.

3. **Event-Driven Processing**: Implemented async processing for large files to prevent timeout issues and improve user experience.

4. **Immutable Audit Trail**: All changes are logged with full context to meet compliance requirements and enable forensic analysis.

5. **Human-in-Loop Design**: System provides recommendations only; all actions require explicit human approval to prevent automated decisions affecting employees.

### Technical Tradeoffs

- **Performance vs Explainability**: Chose rule-based scoring over ML for transparency, accepting slightly lower accuracy
- **Consistency vs Availability**: Used strong consistency for audit data, eventual consistency for dashboard aggregations
- **Security vs Usability**: Implemented strict RBAC which may require more user management overhead
- **Storage vs Processing**: Store both raw and computed data for auditability, accepting higher storage costs

### Enterprise Integration Points

The system is designed for easy integration with existing Tata Motors infrastructure:
- Standard OIDC/SAML for SSO
- REST APIs for integration with existing HR systems
- Standard PostgreSQL for easy backup/restore procedures
- Kubernetes-native for deployment in existing container orchestration

---

*Last updated: 2025-09-11*
