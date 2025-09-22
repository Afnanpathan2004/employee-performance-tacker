"""
Application configuration settings.
"""
from functools import lru_cache
from typing import List, Optional

from pydantic import Field, validator
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    """Application settings."""
    
    # Application
    app_name: str = "Employee Performance Monitoring Platform"
    app_version: str = "1.0.0"
    environment: str = Field(default="development", env="ENVIRONMENT")
    debug: bool = Field(default=False, env="DEBUG")
    
    # Security
    secret_key: str = Field(default="your-secret-key-here-change-in-production", env="SECRET_KEY")
    algorithm: str = Field(default="HS256", env="ALGORITHM")
    access_token_expire_minutes: int = Field(default=30, env="ACCESS_TOKEN_EXPIRE_MINUTES")
    
    # Database
    database_url: str = Field(default="sqlite:///./perfdb_dev.sqlite3", env="DATABASE_URL")
    database_host: str = Field(default="localhost", env="DATABASE_HOST")
    database_port: int = Field(default=5432, env="DATABASE_PORT")
    database_name: str = Field(default="perfdb", env="DATABASE_NAME")
    database_user: str = Field(default="perfuser", env="DATABASE_USER")
    database_password: str = Field(default="", env="DATABASE_PASSWORD")
    
    # Redis
    redis_url: str = Field(default="redis://localhost:6379/0", env="REDIS_URL")
    
    # S3/MinIO
    s3_endpoint: str = Field(default="http://localhost:9000", env="S3_ENDPOINT")
    s3_access_key: str = Field(default="minioadmin", env="S3_ACCESS_KEY")
    s3_secret_key: str = Field(default="minioadmin", env="S3_SECRET_KEY")
    s3_bucket_name: str = Field(default="performance-data", env="S3_BUCKET_NAME")
    s3_region: str = Field(default="us-east-1", env="S3_REGION")
    
    # CORS
    allowed_origins: List[str] = Field(
        default=["http://localhost:3000", "http://127.0.0.1:3000", "http://localhost:3003", "http://127.0.0.1:3003"],
        env="ALLOWED_ORIGINS"
    )
    
    # File Upload
    max_file_size_mb: int = Field(default=50, env="MAX_FILE_SIZE_MB")
    allowed_file_extensions: List[str] = Field(
        default=[".csv", ".xlsx", ".xls"],
        env="ALLOWED_FILE_EXTENSIONS"
    )
    
    # Performance Scoring Weights
    default_attendance_weight: float = Field(default=0.25, env="DEFAULT_ATTENDANCE_WEIGHT")
    default_punctuality_weight: float = Field(default=0.15, env="DEFAULT_PUNCTUALITY_WEIGHT")
    default_output_weight: float = Field(default=0.25, env="DEFAULT_OUTPUT_WEIGHT")
    default_quality_weight: float = Field(default=0.20, env="DEFAULT_QUALITY_WEIGHT")
    default_behavior_weight: float = Field(default=0.10, env="DEFAULT_BEHAVIOR_WEIGHT")
    default_cost_weight: float = Field(default=0.05, env="DEFAULT_COST_WEIGHT")
    
    # Alert Thresholds
    performance_alert_threshold: int = Field(default=60, env="PERFORMANCE_ALERT_THRESHOLD")
    critical_performance_threshold: int = Field(default=40, env="CRITICAL_PERFORMANCE_THRESHOLD")
    
    # OIDC/SAML (Production)
    oidc_client_id: Optional[str] = Field(default=None, env="OIDC_CLIENT_ID")
    oidc_client_secret: Optional[str] = Field(default=None, env="OIDC_CLIENT_SECRET")
    oidc_discovery_url: Optional[str] = Field(default=None, env="OIDC_DISCOVERY_URL")
    saml_entity_id: Optional[str] = Field(default=None, env="SAML_ENTITY_ID")
    saml_sso_url: Optional[str] = Field(default=None, env="SAML_SSO_URL")
    saml_x509_cert: Optional[str] = Field(default=None, env="SAML_X509_CERT")
    
    # Email Configuration
    smtp_host: Optional[str] = Field(default=None, env="SMTP_HOST")
    smtp_port: int = Field(default=587, env="SMTP_PORT")
    smtp_username: Optional[str] = Field(default=None, env="SMTP_USERNAME")
    smtp_password: Optional[str] = Field(default=None, env="SMTP_PASSWORD")
    smtp_use_tls: bool = Field(default=True, env="SMTP_USE_TLS")
    
    # Monitoring
    prometheus_enabled: bool = Field(default=True, env="PROMETHEUS_ENABLED")
    
    # Logging
    log_level: str = Field(default="INFO", env="LOG_LEVEL")
    log_format: str = Field(default="json", env="LOG_FORMAT")
    
    # Data Retention
    data_retention_days: int = Field(default=365, env="DATA_RETENTION_DAYS")
    audit_log_retention_days: int = Field(default=2555, env="AUDIT_LOG_RETENTION_DAYS")  # 7 years
    
    # Security
    enable_rate_limiting: bool = Field(default=True, env="ENABLE_RATE_LIMITING")
    rate_limit_per_minute: int = Field(default=100, env="RATE_LIMIT_PER_MINUTE")
    cors_allow_credentials: bool = Field(default=True, env="CORS_ALLOW_CREDENTIALS")
    
    # Development/Testing
    mock_auth_enabled: bool = Field(default=True, env="MOCK_AUTH_ENABLED")
    test_database_url: Optional[str] = Field(default=None, env="TEST_DATABASE_URL")
    
    @validator("allowed_origins", pre=True)
    def parse_cors_origins(cls, v):
        """Parse CORS origins from string or list."""
        if isinstance(v, str):
            return [origin.strip() for origin in v.split(",")]
        return v
    
    @validator("allowed_file_extensions", pre=True)
    def parse_file_extensions(cls, v):
        """Parse file extensions from string or list."""
        if isinstance(v, str):
            return [ext.strip() for ext in v.split(",")]
        return v
    
    class Config:
        env_file = ".env"
        case_sensitive = False


@lru_cache()
def get_settings() -> Settings:
    """Get cached settings instance."""
    return Settings()


# Global settings instance
settings = get_settings()
