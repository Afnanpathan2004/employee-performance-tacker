"""
File validation service for performance data uploads.
"""
import io
from typing import List, Dict, Any, Optional
from datetime import datetime
import re

import pandas as pd
import structlog

from app.schemas.upload import ValidationReport, ValidationError

logger = structlog.get_logger()

# Required CSV columns
REQUIRED_COLUMNS = [
    "EmployeeID", "Name", "Role", "Department", "Period", "HireDate", 
    "Salary", "WorkDaysExpected", "AttendanceDaysPresent", "LateCount",
    "AbsenceUnexcused", "LeavesApproved", "ProjectDeliverablesCompleted",
    "ExpectedDeliverables", "QualityIssues", "ManagerRemarks", 
    "DisciplinaryRemarks", "OvertimeHours", "CustomerComplaints",
    "RevenueGenerated", "CostCenter"
]

# Numeric columns that should be numbers
NUMERIC_COLUMNS = [
    "Salary", "WorkDaysExpected", "AttendanceDaysPresent", "LateCount",
    "AbsenceUnexcused", "LeavesApproved", "ProjectDeliverablesCompleted",
    "ExpectedDeliverables", "QualityIssues", "OvertimeHours", 
    "CustomerComplaints", "RevenueGenerated"
]

# Date columns
DATE_COLUMNS = ["HireDate"]

# Required non-empty columns
REQUIRED_NON_EMPTY = ["EmployeeID", "Name", "Role", "Department", "Period"]


class FileValidator:
    """Validates uploaded performance data files."""
    
    def __init__(self):
        self.errors: List[ValidationError] = []
        self.warnings: List[ValidationError] = []
    
    async def validate_file(self, content: bytes, file_extension: str) -> ValidationReport:
        """
        Validate uploaded file content.
        
        Args:
            content: File content as bytes
            file_extension: File extension (.csv, .xlsx, etc.)
            
        Returns:
            ValidationReport with errors and warnings
        """
        self.errors = []
        self.warnings = []
        
        try:
            # Read file into DataFrame
            df = self._read_file(content, file_extension)
            
            if df is None:
                self.errors.append(ValidationError(
                    message="Unable to read file. Please check file format and encoding.",
                    severity="error"
                ))
                return ValidationReport(
                    valid=False,
                    errors=self.errors,
                    warnings=self.warnings,
                    total_rows=0,
                    valid_rows=0
                )
            
            # Validate structure
            self._validate_columns(df)
            
            # Validate data types and values
            valid_rows = self._validate_data(df)
            
            # Check for duplicates
            self._check_duplicates(df)
            
            # Validate business rules
            self._validate_business_rules(df)
            
            total_rows = len(df)
            has_critical_errors = len([e for e in self.errors if e.severity == "error"]) > 0
            
            return ValidationReport(
                valid=not has_critical_errors,
                errors=self.errors,
                warnings=self.warnings,
                total_rows=total_rows,
                valid_rows=valid_rows
            )
            
        except Exception as e:
            logger.error("File validation failed", error=str(e), exc_info=True)
            self.errors.append(ValidationError(
                message=f"Validation failed: {str(e)}",
                severity="error"
            ))
            return ValidationReport(
                valid=False,
                errors=self.errors,
                warnings=self.warnings,
                total_rows=0,
                valid_rows=0
            )
    
    def _read_file(self, content: bytes, file_extension: str) -> Optional[pd.DataFrame]:
        """Read file content into DataFrame."""
        try:
            if file_extension == '.csv':
                return pd.read_csv(io.BytesIO(content))
            elif file_extension in ['.xlsx', '.xls']:
                return pd.read_excel(io.BytesIO(content))
            else:
                return None
        except Exception as e:
            logger.error("Failed to read file", error=str(e))
            return None
    
    def _validate_columns(self, df: pd.DataFrame):
        """Validate required columns are present."""
        missing_columns = set(REQUIRED_COLUMNS) - set(df.columns)
        
        if missing_columns:
            self.errors.append(ValidationError(
                message=f"Missing required columns: {', '.join(missing_columns)}",
                severity="error"
            ))
        
        # Check for extra columns (warning)
        extra_columns = set(df.columns) - set(REQUIRED_COLUMNS)
        if extra_columns:
            self.warnings.append(ValidationError(
                message=f"Extra columns found (will be ignored): {', '.join(extra_columns)}",
                severity="warning"
            ))
    
    def _validate_data(self, df: pd.DataFrame) -> int:
        """Validate data types and values."""
        valid_rows = 0
        
        for index, row in df.iterrows():
            row_valid = True
            
            # Check required non-empty fields
            for col in REQUIRED_NON_EMPTY:
                if col in df.columns and (pd.isna(row[col]) or str(row[col]).strip() == ''):
                    self.errors.append(ValidationError(
                        row=index + 2,  # +2 because pandas is 0-indexed and we skip header
                        column=col,
                        message=f"Required field '{col}' is empty",
                        severity="error"
                    ))
                    row_valid = False
            
            # Validate numeric columns
            for col in NUMERIC_COLUMNS:
                if col in df.columns and not pd.isna(row[col]):
                    try:
                        float(row[col])
                        # Check for negative values where they don't make sense
                        if col in ["Salary", "WorkDaysExpected", "AttendanceDaysPresent", "ExpectedDeliverables"] and float(row[col]) < 0:
                            self.warnings.append(ValidationError(
                                row=index + 2,
                                column=col,
                                message=f"Negative value in '{col}' may not be valid",
                                severity="warning"
                            ))
                    except (ValueError, TypeError):
                        self.errors.append(ValidationError(
                            row=index + 2,
                            column=col,
                            message=f"Invalid numeric value in '{col}': {row[col]}",
                            severity="error"
                        ))
                        row_valid = False
            
            # Validate date columns
            for col in DATE_COLUMNS:
                if col in df.columns and not pd.isna(row[col]):
                    try:
                        pd.to_datetime(row[col])
                    except (ValueError, TypeError):
                        self.errors.append(ValidationError(
                            row=index + 2,
                            column=col,
                            message=f"Invalid date format in '{col}': {row[col]}",
                            severity="error"
                        ))
                        row_valid = False
            
            # Validate Period format (YYYY-MM)
            if 'Period' in df.columns and not pd.isna(row['Period']):
                period_str = str(row['Period']).strip()
                if not re.match(r'^\d{4}-\d{2}$', period_str):
                    self.errors.append(ValidationError(
                        row=index + 2,
                        column='Period',
                        message=f"Period must be in YYYY-MM format, got: {period_str}",
                        severity="error"
                    ))
                    row_valid = False
            
            # Validate EmployeeID format
            if 'EmployeeID' in df.columns and not pd.isna(row['EmployeeID']):
                emp_id = str(row['EmployeeID']).strip()
                if not re.match(r'^[A-Z0-9]+$', emp_id):
                    self.warnings.append(ValidationError(
                        row=index + 2,
                        column='EmployeeID',
                        message=f"EmployeeID format may be non-standard: {emp_id}",
                        severity="warning"
                    ))
            
            if row_valid:
                valid_rows += 1
        
        return valid_rows
    
    def _check_duplicates(self, df: pd.DataFrame):
        """Check for duplicate employee records in the same period."""
        if 'EmployeeID' in df.columns and 'Period' in df.columns:
            # Find duplicates
            duplicates = df.duplicated(subset=['EmployeeID', 'Period'], keep=False)
            
            if duplicates.any():
                duplicate_rows = df[duplicates]
                for index, row in duplicate_rows.iterrows():
                    self.errors.append(ValidationError(
                        row=index + 2,
                        column='EmployeeID',
                        message=f"Duplicate record for Employee {row['EmployeeID']} in period {row['Period']}",
                        severity="error"
                    ))
    
    def _validate_business_rules(self, df: pd.DataFrame):
        """Validate business logic rules."""
        for index, row in df.iterrows():
            # Attendance cannot exceed expected days
            if ('AttendanceDaysPresent' in df.columns and 'WorkDaysExpected' in df.columns 
                and not pd.isna(row['AttendanceDaysPresent']) and not pd.isna(row['WorkDaysExpected'])):
                try:
                    attendance = float(row['AttendanceDaysPresent'])
                    expected = float(row['WorkDaysExpected'])
                    if attendance > expected:
                        self.warnings.append(ValidationError(
                            row=index + 2,
                            column='AttendanceDaysPresent',
                            message=f"Attendance days ({attendance}) exceeds expected days ({expected})",
                            severity="warning"
                        ))
                except (ValueError, TypeError):
                    pass  # Already handled in numeric validation
            
            # Deliverables completed cannot exceed expected
            if ('ProjectDeliverablesCompleted' in df.columns and 'ExpectedDeliverables' in df.columns
                and not pd.isna(row['ProjectDeliverablesCompleted']) and not pd.isna(row['ExpectedDeliverables'])):
                try:
                    completed = float(row['ProjectDeliverablesCompleted'])
                    expected = float(row['ExpectedDeliverables'])
                    if completed > expected * 1.5:  # Allow some buffer for over-achievement
                        self.warnings.append(ValidationError(
                            row=index + 2,
                            column='ProjectDeliverablesCompleted',
                            message=f"Deliverables completed ({completed}) significantly exceeds expected ({expected})",
                            severity="warning"
                        ))
                except (ValueError, TypeError):
                    pass
            
            # Salary should be reasonable (basic sanity check)
            if 'Salary' in df.columns and not pd.isna(row['Salary']):
                try:
                    salary = float(row['Salary'])
                    if salary < 10000 or salary > 10000000:  # Basic range check
                        self.warnings.append(ValidationError(
                            row=index + 2,
                            column='Salary',
                            message=f"Salary value ({salary}) may be outside normal range",
                            severity="warning"
                        ))
                except (ValueError, TypeError):
                    pass
