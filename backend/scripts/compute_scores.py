#!/usr/bin/env python3
"""
CLI script for computing performance scores.

Usage:
    python scripts/compute_scores.py --file <file_id> --config <config_id>
    python scripts/compute_scores.py --employee <employee_id> --period <YYYY-MM>
    python scripts/compute_scores.py --all --period <YYYY-MM>
"""
import argparse
import sys
import os
from datetime import datetime
import json

# Add the parent directory to the path to import app modules
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from sqlalchemy.orm import sessionmaker
from sqlalchemy import create_engine

from app.core.config import settings
from app.models.file import UploadedFile
from app.models.employee import Employee
from app.models.performance import PerformanceRecord, PerformanceScore, ComputationConfig
from app.services.scoring_engine import ScoringEngine


def get_db_session():
    """Create database session."""
    engine = create_engine(settings.database_url)
    SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    return SessionLocal()


def get_active_config(db):
    """Get the active computation configuration."""
    config = db.query(ComputationConfig).filter(ComputationConfig.active == True).first()
    if not config:
        print("No active computation configuration found. Using default settings.")
        return None
    return config


def compute_scores_for_file(file_id: str, config_id: str = None):
    """Compute scores for all records in a specific file."""
    db = get_db_session()
    
    try:
        # Get uploaded file
        uploaded_file = db.query(UploadedFile).filter(UploadedFile.id == file_id).first()
        if not uploaded_file:
            print(f"Error: File with ID {file_id} not found.")
            return False
        
        # Get computation config
        if config_id:
            config = db.query(ComputationConfig).filter(ComputationConfig.id == config_id).first()
            if not config:
                print(f"Error: Configuration with ID {config_id} not found.")
                return False
        else:
            config = get_active_config(db)
        
        # Get performance records for this file
        records = db.query(PerformanceRecord).filter(
            PerformanceRecord.source_file_id == file_id
        ).all()
        
        if not records:
            print(f"No performance records found for file {file_id}.")
            return False
        
        print(f"Computing scores for {len(records)} records from file: {uploaded_file.filename}")
        
        # Initialize scoring engine
        scoring_config = None
        if config:
            scoring_config = {
                "weights": config.weights,
                "thresholds": config.thresholds
            }
        
        engine = ScoringEngine(scoring_config)
        
        processed_count = 0
        error_count = 0
        
        for record in records:
            try:
                # Get employee info
                employee = db.query(Employee).filter(
                    Employee.employee_id == record.employee_id
                ).first()
                
                if not employee:
                    print(f"Warning: Employee {record.employee_id} not found in database.")
                    continue
                
                # Prepare data for scoring
                performance_data = {
                    "role": employee.role,
                    "salary": float(employee.current_salary),
                    "work_days_expected": record.work_days_expected,
                    "attendance_days_present": record.attendance_days_present,
                    "late_count": record.late_count,
                    "absence_unexcused": record.absence_unexcused,
                    "leaves_approved": record.leaves_approved,
                    "project_deliverables_completed": record.project_deliverables_completed,
                    "expected_deliverables": record.expected_deliverables,
                    "quality_issues": record.quality_issues,
                    "manager_remarks": record.manager_remarks or "",
                    "disciplinary_remarks": record.disciplinary_remarks or "",
                    "overtime_hours": float(record.overtime_hours) if record.overtime_hours else 0,
                    "customer_complaints": record.customer_complaints,
                    "revenue_generated": float(record.revenue_generated) if record.revenue_generated else 0
                }
                
                # Compute scores
                scores = engine.compute_performance_score(performance_data)
                
                # Check if score already exists for this record and config
                existing_score = db.query(PerformanceScore).filter(
                    PerformanceScore.performance_record_id == record.id,
                    PerformanceScore.computation_config_id == (config.id if config else None)
                ).first()
                
                if existing_score:
                    # Update existing score
                    existing_score.attendance_score = scores["attendance_score"]
                    existing_score.punctuality_score = scores["punctuality_score"]
                    existing_score.output_score = scores["output_score"]
                    existing_score.quality_score = scores["quality_score"]
                    existing_score.behavior_score = scores["behavior_score"]
                    existing_score.cost_score = scores["cost_score"]
                    existing_score.performance_index = scores["performance_index"]
                    existing_score.explanation = scores["explanation"]
                    existing_score.computed_at = datetime.utcnow()
                else:
                    # Create new score record
                    new_score = PerformanceScore(
                        performance_record_id=record.id,
                        computation_config_id=config.id if config else None,
                        attendance_score=scores["attendance_score"],
                        punctuality_score=scores["punctuality_score"],
                        output_score=scores["output_score"],
                        quality_score=scores["quality_score"],
                        behavior_score=scores["behavior_score"],
                        cost_score=scores["cost_score"],
                        performance_index=scores["performance_index"],
                        explanation=scores["explanation"]
                    )
                    db.add(new_score)
                
                processed_count += 1
                print(f"  ✓ {employee.name} ({record.employee_id}): {scores['performance_index']:.1f}")
                
            except Exception as e:
                error_count += 1
                print(f"  ✗ Error processing {record.employee_id}: {str(e)}")
        
        # Commit all changes
        db.commit()
        
        print(f"\nCompleted: {processed_count} records processed, {error_count} errors")
        return error_count == 0
        
    except Exception as e:
        print(f"Error: {str(e)}")
        return False
    finally:
        db.close()


def compute_scores_for_employee(employee_id: str, period: str):
    """Compute scores for a specific employee and period."""
    db = get_db_session()
    
    try:
        # Parse period
        period_date = datetime.strptime(f"{period}-01", "%Y-%m-%d").date()
        
        # Get performance record
        record = db.query(PerformanceRecord).filter(
            PerformanceRecord.employee_id == employee_id,
            PerformanceRecord.period == period_date
        ).first()
        
        if not record:
            print(f"No performance record found for employee {employee_id} in period {period}.")
            return False
        
        # Get employee
        employee = db.query(Employee).filter(Employee.employee_id == employee_id).first()
        if not employee:
            print(f"Employee {employee_id} not found.")
            return False
        
        # Get active config
        config = get_active_config(db)
        
        # Compute scores (reuse logic from compute_scores_for_file)
        scoring_config = None
        if config:
            scoring_config = {
                "weights": config.weights,
                "thresholds": config.thresholds
            }
        
        engine = ScoringEngine(scoring_config)
        
        performance_data = {
            "role": employee.role,
            "salary": float(employee.current_salary),
            "work_days_expected": record.work_days_expected,
            "attendance_days_present": record.attendance_days_present,
            "late_count": record.late_count,
            "absence_unexcused": record.absence_unexcused,
            "leaves_approved": record.leaves_approved,
            "project_deliverables_completed": record.project_deliverables_completed,
            "expected_deliverables": record.expected_deliverables,
            "quality_issues": record.quality_issues,
            "manager_remarks": record.manager_remarks or "",
            "disciplinary_remarks": record.disciplinary_remarks or "",
            "overtime_hours": float(record.overtime_hours) if record.overtime_hours else 0,
            "customer_complaints": record.customer_complaints,
            "revenue_generated": float(record.revenue_generated) if record.revenue_generated else 0
        }
        
        scores = engine.compute_performance_score(performance_data)
        
        print(f"Performance scores for {employee.name} ({employee_id}) - {period}:")
        print(f"  Attendance: {scores['attendance_score']:.1f}")
        print(f"  Punctuality: {scores['punctuality_score']:.1f}")
        print(f"  Output: {scores['output_score']:.1f}")
        print(f"  Quality: {scores['quality_score']:.1f}")
        print(f"  Behavior: {scores['behavior_score']:.1f}")
        print(f"  Cost Efficiency: {scores['cost_score']:.1f}")
        print(f"  Overall Index: {scores['performance_index']:.1f}")
        print(f"\nExplanation: {scores['explanation']['summary']}")
        
        return True
        
    except Exception as e:
        print(f"Error: {str(e)}")
        return False
    finally:
        db.close()


def compute_scores_for_all(period: str):
    """Compute scores for all employees in a specific period."""
    db = get_db_session()
    
    try:
        # Parse period
        period_date = datetime.strptime(f"{period}-01", "%Y-%m-%d").date()
        
        # Get all performance records for the period
        records = db.query(PerformanceRecord).filter(
            PerformanceRecord.period == period_date
        ).all()
        
        if not records:
            print(f"No performance records found for period {period}.")
            return False
        
        print(f"Computing scores for all {len(records)} employees in period {period}")
        
        # Get active config
        config = get_active_config(db)
        
        # Initialize scoring engine
        scoring_config = None
        if config:
            scoring_config = {
                "weights": config.weights,
                "thresholds": config.thresholds
            }
        
        engine = ScoringEngine(scoring_config)
        
        processed_count = 0
        error_count = 0
        
        for record in records:
            try:
                # Get employee
                employee = db.query(Employee).filter(
                    Employee.employee_id == record.employee_id
                ).first()
                
                if not employee:
                    print(f"Warning: Employee {record.employee_id} not found.")
                    continue
                
                # Prepare performance data
                performance_data = {
                    "role": employee.role,
                    "salary": float(employee.current_salary),
                    "work_days_expected": record.work_days_expected,
                    "attendance_days_present": record.attendance_days_present,
                    "late_count": record.late_count,
                    "absence_unexcused": record.absence_unexcused,
                    "leaves_approved": record.leaves_approved,
                    "project_deliverables_completed": record.project_deliverables_completed,
                    "expected_deliverables": record.expected_deliverables,
                    "quality_issues": record.quality_issues,
                    "manager_remarks": record.manager_remarks or "",
                    "disciplinary_remarks": record.disciplinary_remarks or "",
                    "overtime_hours": float(record.overtime_hours) if record.overtime_hours else 0,
                    "customer_complaints": record.customer_complaints,
                    "revenue_generated": float(record.revenue_generated) if record.revenue_generated else 0
                }
                
                # Compute scores
                scores = engine.compute_performance_score(performance_data)
                
                # Save or update score
                existing_score = db.query(PerformanceScore).filter(
                    PerformanceScore.performance_record_id == record.id,
                    PerformanceScore.computation_config_id == (config.id if config else None)
                ).first()
                
                if existing_score:
                    # Update existing
                    existing_score.attendance_score = scores["attendance_score"]
                    existing_score.punctuality_score = scores["punctuality_score"]
                    existing_score.output_score = scores["output_score"]
                    existing_score.quality_score = scores["quality_score"]
                    existing_score.behavior_score = scores["behavior_score"]
                    existing_score.cost_score = scores["cost_score"]
                    existing_score.performance_index = scores["performance_index"]
                    existing_score.explanation = scores["explanation"]
                    existing_score.computed_at = datetime.utcnow()
                else:
                    # Create new
                    new_score = PerformanceScore(
                        performance_record_id=record.id,
                        computation_config_id=config.id if config else None,
                        attendance_score=scores["attendance_score"],
                        punctuality_score=scores["punctuality_score"],
                        output_score=scores["output_score"],
                        quality_score=scores["quality_score"],
                        behavior_score=scores["behavior_score"],
                        cost_score=scores["cost_score"],
                        performance_index=scores["performance_index"],
                        explanation=scores["explanation"]
                    )
                    db.add(new_score)
                
                processed_count += 1
                print(f"  ✓ {employee.name}: {scores['performance_index']:.1f}")
                
            except Exception as e:
                error_count += 1
                print(f"  ✗ Error processing {record.employee_id}: {str(e)}")
        
        # Commit changes
        db.commit()
        
        print(f"\nCompleted: {processed_count} employees processed, {error_count} errors")
        return error_count == 0
        
    except Exception as e:
        print(f"Error: {str(e)}")
        return False
    finally:
        db.close()


def main():
    """Main CLI function."""
    parser = argparse.ArgumentParser(description="Compute performance scores")
    
    # Mutually exclusive group for different modes
    group = parser.add_mutually_exclusive_group(required=True)
    group.add_argument("--file", help="Process all records from a specific file ID")
    group.add_argument("--employee", help="Process specific employee ID")
    group.add_argument("--all", action="store_true", help="Process all employees for a period")
    
    parser.add_argument("--config", help="Computation configuration ID (optional)")
    parser.add_argument("--period", help="Period in YYYY-MM format (required for --employee and --all)")
    
    args = parser.parse_args()
    
    # Validate arguments
    if (args.employee or args.all) and not args.period:
        parser.error("--period is required when using --employee or --all")
    
    if args.file and args.period:
        parser.error("--period cannot be used with --file")
    
    # Execute based on mode
    success = False
    
    if args.file:
        success = compute_scores_for_file(args.file, args.config)
    elif args.employee:
        success = compute_scores_for_employee(args.employee, args.period)
    elif args.all:
        success = compute_scores_for_all(args.period)
    
    sys.exit(0 if success else 1)


if __name__ == "__main__":
    main()
