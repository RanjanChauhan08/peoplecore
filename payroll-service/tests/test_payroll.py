import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from app.payroll import SalaryComponent, calculate_payroll
from app.analytics import AttendanceSample, summarize_workforce


def test_basic_payroll_calculation():
    components = [
        SalaryComponent(component_type="basic", name="Basic", amount=50000, is_percentage=False),
        SalaryComponent(component_type="hra", name="HRA", amount=20, is_percentage=True),
        SalaryComponent(component_type="tax", name="Tax", amount=10, is_percentage=True),
    ]
    result = calculate_payroll(components)
    assert result.gross_pay == 60000.0  # 50000 + 20% of 50000
    assert result.total_deductions == 5000.0  # 10% of 50000
    assert result.net_pay == 55000.0


def test_payroll_handles_no_percentage_components():
    components = [SalaryComponent(component_type="basic", name="Basic", amount=40000, is_percentage=False)]
    result = calculate_payroll(components)
    assert result.net_pay == 40000.0


def test_workforce_summary_empty_is_safe():
    summary = summarize_workforce([])
    assert summary.headcount == 0
    assert summary.avg_attendance_rate == 0.0


def test_workforce_summary_computes_rate():
    samples = [
        AttendanceSample(employee_id="e1", days_present=18, days_absent=1, days_on_leave=1),
        AttendanceSample(employee_id="e2", days_present=20, days_absent=0, days_on_leave=0),
    ]
    summary = summarize_workforce(samples)
    assert summary.headcount == 2
    assert 0 < summary.avg_attendance_rate <= 1
