"""Initial database schema

Revision ID: 001
Revises: 
Create Date: 2025-09-11 09:33:00.000000

"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision = '001'
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Create enums
    op.execute("CREATE TYPE user_role AS ENUM ('admin', 'hr', 'manager', 'viewer')")
    op.execute("CREATE TYPE action_type AS ENUM ('warning', 'investigate', 'terminate_recommendation', 'promotion_consideration')")
    op.execute("CREATE TYPE action_status AS ENUM ('pending', 'manager_reviewed', 'hr_approved', 'completed', 'rejected')")
    
    # Create users table
    op.create_table('users',
        sa.Column('id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('username', sa.String(length=100), nullable=False),
        sa.Column('email', sa.String(length=255), nullable=False),
        sa.Column('full_name', sa.String(length=255), nullable=False),
        sa.Column('hashed_password', sa.String(length=255), nullable=True),
        sa.Column('is_active', sa.Boolean(), nullable=False),
        sa.Column('is_verified', sa.Boolean(), nullable=False),
        sa.Column('role', postgresql.ENUM('admin', 'hr', 'manager', 'viewer', name='user_role'), nullable=False),
        sa.Column('department', sa.String(length=100), nullable=True),
        sa.Column('external_id', sa.String(length=255), nullable=True),
        sa.Column('created_at', sa.DateTime(), nullable=False),
        sa.Column('last_login', sa.DateTime(), nullable=True),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_users_email'), 'users', ['email'], unique=True)
    op.create_index(op.f('ix_users_external_id'), 'users', ['external_id'], unique=True)
    op.create_index(op.f('ix_users_username'), 'users', ['username'], unique=True)

    # Create employees table
    op.create_table('employees',
        sa.Column('id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('employee_id', sa.String(length=50), nullable=False),
        sa.Column('name', sa.String(length=255), nullable=False),
        sa.Column('role', sa.String(length=100), nullable=False),
        sa.Column('department', sa.String(length=100), nullable=False),
        sa.Column('hire_date', sa.Date(), nullable=False),
        sa.Column('current_salary', sa.Numeric(precision=12, scale=2), nullable=False),
        sa.Column('cost_center', sa.String(length=50), nullable=False),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_employees_cost_center'), 'employees', ['cost_center'])
    op.create_index(op.f('ix_employees_department'), 'employees', ['department'])
    op.create_index(op.f('ix_employees_employee_id'), 'employees', ['employee_id'], unique=True)
    op.create_index('ix_employee_dept_role', 'employees', ['department', 'role'])

    # Create uploaded_files table
    op.create_table('uploaded_files',
        sa.Column('id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('filename', sa.String(length=255), nullable=False),
        sa.Column('original_filename', sa.String(length=255), nullable=False),
        sa.Column('file_size', sa.Integer(), nullable=False),
        sa.Column('content_type', sa.String(length=100), nullable=False),
        sa.Column('checksum', sa.String(length=64), nullable=False),
        sa.Column('s3_bucket', sa.String(length=100), nullable=False),
        sa.Column('s3_key', sa.String(length=500), nullable=False),
        sa.Column('s3_path', sa.String(length=1000), nullable=False),
        sa.Column('uploader', sa.String(length=100), nullable=False),
        sa.Column('upload_period', sa.String(length=7), nullable=False),
        sa.Column('processing_status', sa.String(length=20), nullable=False),
        sa.Column('processing_error', sa.Text(), nullable=True),
        sa.Column('records_processed', sa.Integer(), nullable=True),
        sa.Column('records_failed', sa.Integer(), nullable=True),
        sa.Column('validation_errors', sa.Text(), nullable=True),
        sa.Column('validation_warnings', sa.Text(), nullable=True),
        sa.Column('uploaded_at', sa.DateTime(), nullable=False),
        sa.Column('processed_at', sa.DateTime(), nullable=True),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_uploaded_files_checksum'), 'uploaded_files', ['checksum'])
    op.create_index(op.f('ix_uploaded_files_processing_status'), 'uploaded_files', ['processing_status'])
    op.create_index(op.f('ix_uploaded_files_upload_period'), 'uploaded_files', ['upload_period'])

    # Create computation_configs table
    op.create_table('computation_configs',
        sa.Column('id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('name', sa.String(length=100), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('weights', sa.JSON(), nullable=False),
        sa.Column('thresholds', sa.JSON(), nullable=False),
        sa.Column('created_by', sa.String(length=100), nullable=False),
        sa.Column('active', sa.Boolean(), nullable=False),
        sa.Column('created_at', sa.DateTime(), nullable=False),
        sa.PrimaryKeyConstraint('id')
    )

    # Create performance_records table
    op.create_table('performance_records',
        sa.Column('id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('employee_id', sa.String(length=50), nullable=False),
        sa.Column('period', sa.Date(), nullable=False),
        sa.Column('work_days_expected', sa.Integer(), nullable=False),
        sa.Column('attendance_days_present', sa.Integer(), nullable=False),
        sa.Column('late_count', sa.Integer(), nullable=False),
        sa.Column('absence_unexcused', sa.Integer(), nullable=False),
        sa.Column('leaves_approved', sa.Integer(), nullable=False),
        sa.Column('project_deliverables_completed', sa.Integer(), nullable=False),
        sa.Column('expected_deliverables', sa.Integer(), nullable=False),
        sa.Column('quality_issues', sa.Integer(), nullable=False),
        sa.Column('manager_remarks', sa.Text(), nullable=True),
        sa.Column('disciplinary_remarks', sa.Text(), nullable=True),
        sa.Column('overtime_hours', sa.Numeric(precision=5, scale=2), nullable=False),
        sa.Column('customer_complaints', sa.Integer(), nullable=False),
        sa.Column('revenue_generated', sa.Numeric(precision=15, scale=2), nullable=False),
        sa.Column('source_file_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('created_at', sa.DateTime(), nullable=False),
        sa.ForeignKeyConstraint(['employee_id'], ['employees.employee_id'], ),
        sa.ForeignKeyConstraint(['source_file_id'], ['uploaded_files.id'], ),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_performance_records_employee_id'), 'performance_records', ['employee_id'])
    op.create_index(op.f('ix_performance_records_period'), 'performance_records', ['period'])

    # Create performance_scores table
    op.create_table('performance_scores',
        sa.Column('id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('performance_record_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('computation_config_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('attendance_score', sa.Numeric(precision=5, scale=2), nullable=False),
        sa.Column('punctuality_score', sa.Numeric(precision=5, scale=2), nullable=False),
        sa.Column('output_score', sa.Numeric(precision=5, scale=2), nullable=False),
        sa.Column('quality_score', sa.Numeric(precision=5, scale=2), nullable=False),
        sa.Column('behavior_score', sa.Numeric(precision=5, scale=2), nullable=False),
        sa.Column('cost_score', sa.Numeric(precision=5, scale=2), nullable=False),
        sa.Column('performance_index', sa.Numeric(precision=5, scale=2), nullable=False),
        sa.Column('explanation', sa.JSON(), nullable=False),
        sa.Column('computed_at', sa.DateTime(), nullable=False),
        sa.ForeignKeyConstraint(['computation_config_id'], ['computation_configs.id'], ),
        sa.ForeignKeyConstraint(['performance_record_id'], ['performance_records.id'], ),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_performance_scores_performance_index'), 'performance_scores', ['performance_index'])

    # Create hr_actions table
    op.create_table('hr_actions',
        sa.Column('id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('employee_id', sa.String(length=50), nullable=False),
        sa.Column('action_type', postgresql.ENUM('warning', 'investigate', 'terminate_recommendation', 'promotion_consideration', name='action_type'), nullable=False),
        sa.Column('status', postgresql.ENUM('pending', 'manager_reviewed', 'hr_approved', 'completed', 'rejected', name='action_status'), nullable=False),
        sa.Column('priority', sa.String(length=10), nullable=False),
        sa.Column('title', sa.String(length=255), nullable=False),
        sa.Column('description', sa.Text(), nullable=False),
        sa.Column('system_recommendation', sa.Text(), nullable=True),
        sa.Column('performance_score_reference', postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column('manager_notes', sa.Text(), nullable=True),
        sa.Column('manager_approved_by', sa.String(length=100), nullable=True),
        sa.Column('manager_approved_at', sa.DateTime(), nullable=True),
        sa.Column('hr_notes', sa.Text(), nullable=True),
        sa.Column('hr_approved_by', sa.String(length=100), nullable=True),
        sa.Column('hr_approved_at', sa.DateTime(), nullable=True),
        sa.Column('completed_notes', sa.Text(), nullable=True),
        sa.Column('completed_by', sa.String(length=100), nullable=True),
        sa.Column('completed_at', sa.DateTime(), nullable=True),
        sa.Column('due_date', sa.DateTime(), nullable=True),
        sa.Column('follow_up_date', sa.DateTime(), nullable=True),
        sa.Column('created_by', sa.String(length=100), nullable=False),
        sa.Column('created_at', sa.DateTime(), nullable=False),
        sa.Column('updated_at', sa.DateTime(), nullable=True),
        sa.ForeignKeyConstraint(['employee_id'], ['employees.employee_id'], ),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_hr_actions_employee_id'), 'hr_actions', ['employee_id'])
    op.create_index(op.f('ix_hr_actions_status'), 'hr_actions', ['status'])

    # Create audit_logs table
    op.create_table('audit_logs',
        sa.Column('id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('user_id', sa.String(length=100), nullable=False),
        sa.Column('user_role', sa.String(length=20), nullable=False),
        sa.Column('action', sa.String(length=100), nullable=False),
        sa.Column('target_table', sa.String(length=50), nullable=False),
        sa.Column('target_id', sa.String(length=100), nullable=False),
        sa.Column('changes', sa.JSON(), nullable=True),
        sa.Column('correlation_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('ip_address', sa.String(length=45), nullable=True),
        sa.Column('user_agent', sa.Text(), nullable=True),
        sa.Column('timestamp', sa.DateTime(), nullable=False),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_audit_logs_action'), 'audit_logs', ['action'])
    op.create_index(op.f('ix_audit_logs_correlation_id'), 'audit_logs', ['correlation_id'])
    op.create_index(op.f('ix_audit_logs_target_id'), 'audit_logs', ['target_id'])
    op.create_index(op.f('ix_audit_logs_timestamp'), 'audit_logs', ['timestamp'])
    op.create_index(op.f('ix_audit_logs_user_id'), 'audit_logs', ['user_id'])
    op.create_index('ix_audit_target', 'audit_logs', ['target_table', 'target_id'])
    op.create_index('ix_audit_timestamp_desc', 'audit_logs', ['timestamp'])
    op.create_index('ix_audit_user_action', 'audit_logs', ['user_id', 'action'])


def downgrade() -> None:
    # Drop tables in reverse order
    op.drop_table('audit_logs')
    op.drop_table('hr_actions')
    op.drop_table('performance_scores')
    op.drop_table('performance_records')
    op.drop_table('computation_configs')
    op.drop_table('uploaded_files')
    op.drop_table('employees')
    op.drop_table('users')
    
    # Drop enums
    op.execute("DROP TYPE IF EXISTS action_status")
    op.execute("DROP TYPE IF EXISTS action_type")
    op.execute("DROP TYPE IF EXISTS user_role")
