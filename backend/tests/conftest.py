"""
Pytest configuration and fixtures.
"""
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
import tempfile
import os

from app.main import app
from app.core.database import get_db, Base
from app.core.config import settings


@pytest.fixture(scope="session")
def test_db():
    """Create test database."""
    # Use in-memory SQLite for tests
    engine = create_engine(
        "sqlite:///./test.db",
        connect_args={"check_same_thread": False}
    )
    
    # Create tables
    Base.metadata.create_all(bind=engine)
    
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    
    yield TestingSessionLocal
    
    # Cleanup
    os.unlink("./test.db")


@pytest.fixture
def db_session(test_db):
    """Create database session for test."""
    session = test_db()
    try:
        yield session
    finally:
        session.close()


@pytest.fixture
def client(db_session):
    """Create test client."""
    def override_get_db():
        try:
            yield db_session
        finally:
            pass
    
    app.dependency_overrides[get_db] = override_get_db
    
    with TestClient(app) as test_client:
        yield test_client
    
    app.dependency_overrides.clear()


@pytest.fixture
def auth_headers():
    """Mock authentication headers."""
    return {"Authorization": "Bearer mock_admin"}


@pytest.fixture
def sample_employee_data():
    """Sample employee data for testing."""
    return {
        "employee_id": "TEST001",
        "name": "Test Employee",
        "role": "Developer",
        "department": "Engineering",
        "hire_date": "2020-01-01",
        "current_salary": 75000,
        "cost_center": "ENG001"
    }


@pytest.fixture
def sample_performance_data():
    """Sample performance data for testing."""
    return {
        "EmployeeID": "TEST001",
        "Name": "Test Employee", 
        "Role": "Developer",
        "Department": "Engineering",
        "Period": "2025-07",
        "HireDate": "2020-01-01",
        "Salary": 75000,
        "WorkDaysExpected": 22,
        "AttendanceDaysPresent": 20,
        "LateCount": 2,
        "AbsenceUnexcused": 0,
        "LeavesApproved": 2,
        "ProjectDeliverablesCompleted": 8,
        "ExpectedDeliverables": 8,
        "QualityIssues": 1,
        "ManagerRemarks": "Good performance overall",
        "DisciplinaryRemarks": "",
        "OvertimeHours": 10,
        "CustomerComplaints": 0,
        "RevenueGenerated": 250000,
        "CostCenter": "ENG001"
    }
