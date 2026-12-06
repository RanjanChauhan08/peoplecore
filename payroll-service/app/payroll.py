from typing import List
from pydantic import BaseModel


class SalaryComponent(BaseModel):
    component_type: str  # basic | hra | allowance | deduction | tax
    name: str
    amount: float
    is_percentage: bool = False


class PayrollResult(BaseModel):
    gross_pay: float
    total_deductions: float
    net_pay: float
    lines: list


def calculate_payroll(components: List[SalaryComponent]) -> PayrollResult:
    """Pure calculation: resolves percentage components against the basic salary,
    sums earnings vs deductions/tax, and returns an itemized breakdown."""
    basic = next((c.amount for c in components if c.component_type == "basic"), 0.0)

    gross = 0.0
    deductions = 0.0
    lines = []
    for c in components:
        value = (basic * c.amount / 100.0) if c.is_percentage else c.amount
        lines.append({"name": c.name, "type": c.component_type, "amount": round(value, 2)})
        if c.component_type in ("deduction", "tax"):
            deductions += value
        else:
            gross += value

    net = gross - deductions
    return PayrollResult(
        gross_pay=round(gross, 2),
        total_deductions=round(deductions, 2),
        net_pay=round(net, 2),
        lines=lines,
    )
