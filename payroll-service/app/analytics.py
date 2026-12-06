from typing import List
from pydantic import BaseModel


class AttendanceSample(BaseModel):
    employee_id: str
    days_present: int
    days_absent: int
    days_on_leave: int


class WorkforceSummary(BaseModel):
    headcount: int
    avg_attendance_rate: float
    avg_leave_days: float


def summarize_workforce(samples: List[AttendanceSample]) -> WorkforceSummary:
    if not samples:
        return WorkforceSummary(headcount=0, avg_attendance_rate=0.0, avg_leave_days=0.0)

    rates = []
    leave_days = []
    for s in samples:
        total = s.days_present + s.days_absent + s.days_on_leave
        rate = (s.days_present / total) if total > 0 else 0.0
        rates.append(rate)
        leave_days.append(s.days_on_leave)

    return WorkforceSummary(
        headcount=len(samples),
        avg_attendance_rate=round(sum(rates) / len(rates), 4),
        avg_leave_days=round(sum(leave_days) / len(leave_days), 2),
    )
