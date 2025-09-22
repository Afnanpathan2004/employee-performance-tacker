-- Initialize database with required extensions and basic setup
-- This script runs automatically when PostgreSQL container starts

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- Create database if not exists (handled by POSTGRES_DB env var)
-- CREATE DATABASE perfdb;

-- Grant permissions
GRANT ALL PRIVILEGES ON DATABASE perfdb TO perfuser;

-- Create schemas for better organization
CREATE SCHEMA IF NOT EXISTS performance;
CREATE SCHEMA IF NOT EXISTS audit;
CREATE SCHEMA IF NOT EXISTS config;

-- Grant schema permissions
GRANT ALL ON SCHEMA performance TO perfuser;
GRANT ALL ON SCHEMA audit TO perfuser;
GRANT ALL ON SCHEMA config TO perfuser;

-- Create initial admin user role enum
DO $$ BEGIN
    CREATE TYPE user_role AS ENUM ('admin', 'hr', 'manager', 'viewer');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Create performance index status enum
DO $$ BEGIN
    CREATE TYPE performance_status AS ENUM ('excellent', 'good', 'average', 'poor', 'critical');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Create action type enum
DO $$ BEGIN
    CREATE TYPE action_type AS ENUM ('warning', 'investigate', 'terminate_recommendation', 'promotion_consideration');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;
