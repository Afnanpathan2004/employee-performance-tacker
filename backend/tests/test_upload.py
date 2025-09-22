"""
Tests for file upload functionality.
"""
import pytest
import io
import csv
from unittest.mock import patch, AsyncMock

from app.services.file_validator import FileValidator
from app.schemas.upload import ValidationError


class TestFileValidator:
    """Test file validation service."""
    
    @pytest.mark.asyncio
    async def test_validate_csv_success(self, sample_performance_data):
        """Test successful CSV validation."""
        validator = FileValidator()
        
        # Create CSV content
        output = io.StringIO()
        writer = csv.DictWriter(output, fieldnames=sample_performance_data.keys())
        writer.writeheader()
        writer.writerow(sample_performance_data)
        csv_content = output.getvalue().encode('utf-8')
        
        # Validate
        report = await validator.validate_file(csv_content, '.csv')
        
        assert report.valid is True
        assert report.total_rows == 1
        assert report.valid_rows == 1
        assert len(report.errors) == 0
    
    @pytest.mark.asyncio
    async def test_validate_missing_columns(self):
        """Test validation with missing required columns."""
        validator = FileValidator()
        
        # Create CSV with missing columns
        incomplete_data = {"EmployeeID": "TEST001", "Name": "Test"}
        output = io.StringIO()
        writer = csv.DictWriter(output, fieldnames=incomplete_data.keys())
        writer.writeheader()
        writer.writerow(incomplete_data)
        csv_content = output.getvalue().encode('utf-8')
        
        # Validate
        report = await validator.validate_file(csv_content, '.csv')
        
        assert report.valid is False
        assert len(report.errors) > 0
        assert any("Missing required columns" in error.message for error in report.errors)
    
    @pytest.mark.asyncio
    async def test_validate_duplicate_employees(self, sample_performance_data):
        """Test validation with duplicate employee records."""
        validator = FileValidator()
        
        # Create CSV with duplicate records
        output = io.StringIO()
        writer = csv.DictWriter(output, fieldnames=sample_performance_data.keys())
        writer.writeheader()
        writer.writerow(sample_performance_data)
        writer.writerow(sample_performance_data)  # Duplicate
        csv_content = output.getvalue().encode('utf-8')
        
        # Validate
        report = await validator.validate_file(csv_content, '.csv')
        
        assert report.valid is False
        assert any("Duplicate record" in error.message for error in report.errors)
    
    @pytest.mark.asyncio
    async def test_validate_invalid_numeric_values(self, sample_performance_data):
        """Test validation with invalid numeric values."""
        validator = FileValidator()
        
        # Modify data with invalid numeric value
        invalid_data = sample_performance_data.copy()
        invalid_data["Salary"] = "not_a_number"
        
        output = io.StringIO()
        writer = csv.DictWriter(output, fieldnames=invalid_data.keys())
        writer.writeheader()
        writer.writerow(invalid_data)
        csv_content = output.getvalue().encode('utf-8')
        
        # Validate
        report = await validator.validate_file(csv_content, '.csv')
        
        assert report.valid is False
        assert any("Invalid numeric value" in error.message for error in report.errors)


class TestUploadEndpoints:
    """Test upload API endpoints."""
    
    @pytest.mark.asyncio
    async def test_upload_file_success(self, client, auth_headers, sample_performance_data):
        """Test successful file upload."""
        # Create CSV content
        output = io.StringIO()
        writer = csv.DictWriter(output, fieldnames=sample_performance_data.keys())
        writer.writeheader()
        writer.writerow(sample_performance_data)
        csv_content = output.getvalue().encode('utf-8')
        
        # Mock S3 service
        with patch('app.api.v1.endpoints.upload.S3Service') as mock_s3:
            mock_s3.return_value.upload_file = AsyncMock(return_value="s3://test/path")
            
            response = client.post(
                "/api/v1/upload/",
                files={"file": ("test.csv", io.BytesIO(csv_content), "text/csv")},
                data={"period": "2025-07"},
                headers=auth_headers
            )
        
        assert response.status_code == 200
        data = response.json()
        assert "file_id" in data
        assert data["status"] == "uploaded"
        assert data["validation_report"]["valid"] is True
    
    def test_upload_file_invalid_period(self, client, auth_headers):
        """Test upload with invalid period format."""
        response = client.post(
            "/api/v1/upload/",
            files={"file": ("test.csv", io.BytesIO(b"test"), "text/csv")},
            data={"period": "invalid-period"},
            headers=auth_headers
        )
        
        assert response.status_code == 400
        assert "Period must be in YYYY-MM format" in response.json()["detail"]
    
    def test_upload_file_unauthorized(self, client):
        """Test upload without authentication."""
        response = client.post(
            "/api/v1/upload/",
            files={"file": ("test.csv", io.BytesIO(b"test"), "text/csv")},
            data={"period": "2025-07"}
        )
        
        assert response.status_code == 401
