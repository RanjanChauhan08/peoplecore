import os
from typing import List
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel

from .payroll import SalaryComponent, PayrollResult, calculate_payroll
from .analytics import AttendanceSample, WorkforceSummary, summarize_workforce

app = FastAPI(title="PeopleCore Payroll & Analytics Service")


@app.get("/healthz")
def healthz():
    return {"status": "ok"}


class CalculateRequest(BaseModel):
    components: List[SalaryComponent]


@app.post("/calculate", response_model=PayrollResult)
def calculate(req: CalculateRequest):
    if not req.components:
        raise HTTPException(status_code=400, detail="components must not be empty")
    return calculate_payroll(req.components)


class WorkforceRequest(BaseModel):
    samples: List[AttendanceSample]


@app.post("/analytics/workforce-summary", response_model=WorkforceSummary)
def workforce_summary(req: WorkforceRequest):
    return summarize_workforce(req.samples)
