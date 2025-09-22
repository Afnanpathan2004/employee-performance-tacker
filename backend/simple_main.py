#!/usr/bin/env python3
"""
Simplified main FastAPI application without problematic dependencies.
"""
from fastapi import FastAPI, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel
from typing import Dict, Any, List, Optional
import uvicorn

# Simple FastAPI app
app = FastAPI(
    title="Employee Performance Tracker API",
    description="Simplified API for Employee Performance Monitoring",
    version="1.0.0"
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:3001"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Security
security = HTTPBearer()

# Mock data
MOCK_USERS = {
    "admin": {"username": "admin", "email": "admin@company.com", "role": "admin"},
    "manager": {"username": "manager", "email": "manager@company.com", "role": "manager"},
    "hr": {"username": "hr", "email": "hr@company.com", "role": "hr"}
}

MOCK_EMPLOYEES = [
    {"id": 1, "name": "John Doe", "department": "Engineering", "score": 85},
    {"id": 2, "name": "Jane Smith", "department": "Marketing", "score": 92},
    {"id": 3, "name": "Bob Johnson", "department": "Sales", "score": 78}
]

# Pydantic models
class LoginRequest(BaseModel):
    username: str
    password: str

class LoginResponse(BaseModel):
    access_token: str
    token_type: str
    user_info: Dict[str, Any]

class Employee(BaseModel):
    id: int
    name: str
    department: str
    score: int

# Simple auth dependency
async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    token = credentials.credentials
    if token.startswith("mock_"):
        username = token[5:]
        if username in MOCK_USERS:
            return MOCK_USERS[username]
    return MOCK_USERS["admin"]  # Default to admin

# Routes
@app.get("/")
async def root():
    return {"message": "Employee Performance Tracker API", "status": "running"}

@app.get("/health")
async def health():
    return {"status": "healthy", "service": "employee-performance-tracker"}

@app.post("/api/v1/auth/login", response_model=LoginResponse)
async def login(request: LoginRequest):
    if request.username in MOCK_USERS and request.password == "password":
        user = MOCK_USERS[request.username]
        return LoginResponse(
            access_token=f"mock_{request.username}",
            token_type="bearer",
            user_info=user
        )
    raise HTTPException(status_code=401, detail="Invalid credentials")

@app.get("/api/v1/auth/me")
async def get_me(current_user: Dict[str, Any] = Depends(get_current_user)):
    return current_user

@app.get("/api/v1/employees", response_model=List[Employee])
async def get_employees(current_user: Dict[str, Any] = Depends(get_current_user)):
    return MOCK_EMPLOYEES

@app.get("/api/v1/dashboard/summary")
async def get_dashboard_summary(current_user: Dict[str, Any] = Depends(get_current_user)):
    return {
        "total_employees": len(MOCK_EMPLOYEES),
        "average_score": sum(emp["score"] for emp in MOCK_EMPLOYEES) / len(MOCK_EMPLOYEES),
        "departments": list(set(emp["department"] for emp in MOCK_EMPLOYEES))
    }

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)
