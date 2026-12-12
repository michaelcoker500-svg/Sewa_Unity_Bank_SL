from fastapi import APIRouter
from pydantic import BaseModel, Field
from typing import List, Optional

router = APIRouter(prefix="/api", tags=["bankwise"])


class ChatRequest(BaseModel):
    question: str = Field(..., min_length=1, max_length=1500)
    session_id: Optional[str] = None


class LoanCalcRequest(BaseModel):
    principal: float = Field(..., gt=0)
    annual_rate: float = Field(..., ge=0, le=100)
    months: int = Field(..., gt=0, le=360)


class SavingsCalcRequest(BaseModel):
    initial_deposit: float = Field(..., ge=0)
    monthly_contribution: float = Field(..., ge=0)
    annual_rate: float = Field(..., ge=0, le=100)
    months: int = Field(..., gt=0, le=600)


@router.get("/products")
def list_products():
    return {
        "source": "demonstration_catalog",
        "items": [
            {
                "id": "flexi-savings",
                "name": "Sewa Flexi Savings Account",
                "category": "Savings",
                "interestRate": "6.5% p.a.",
                "minDeposit": "SLL 250",
                "summary": "Everyday interest-bearing savings with zero monthly maintenance fee.",
            },
            {
                "id": "salary-personal-loan",
                "name": "Sewa Salary Personal Loan",
                "category": "Personal Loans",
                "interestRate": "16.5% p.a.",
                "minDeposit": "Salary Domiciliation",
                "summary": "Unsecured personal financing up to 36 months for salaried employees.",
            },
            {
                "id": "sme-growth-loan",
                "name": "SME Commercial Growth Loan",
                "category": "SME Loans",
                "interestRate": "14.2% p.a.",
                "minDeposit": "12M Business Statements",
                "summary": "Working capital and equipment expansion financing for registered SMEs.",
            },
        ],
    }


@router.get("/fees")
def list_fees():
    return {
        "source": "demonstration_tariff",
        "items": [
            {
                "id": "fee-1",
                "service": "Internal Sewa-to-Sewa Transfer",
                "category": "Transfers",
                "fee": "Free",
                "notes": "Instant settlement via mobile & web.",
            },
            {
                "id": "fee-2",
                "service": "Domestic Interbank RTGS / ACH",
                "category": "Transfers",
                "fee": "SLL 15 flat",
                "notes": "Same-day clearing before 15:00 GMT.",
            },
            {
                "id": "fee-3",
                "service": "International SWIFT Wire",
                "category": "International",
                "fee": "0.5% (Min SLL 250)",
                "notes": "Correspondent bank charges may apply.",
            },
        ],
    }


@router.post("/chat/ask")
def ask_assistant(payload: ChatRequest):
    return {
        "mode": "demo",
        "status": "knowledge_unavailable",
        "answer": (
            "DEMO MODE: I could not verify this information from approved, indexed "
            "banking documents. Please contact the bank for confirmed information."
        ),
        "citations": [],
        "compliance_note": "Informational guidance only; not a binding credit or financial offer.",
    }


@router.post("/calculators/loan")
def calculate_loan(payload: LoanCalcRequest):
    r = (payload.annual_rate / 100.0) / 12.0
    n = payload.months
    if r == 0:
        monthly_payment = payload.principal / n
    else:
        monthly_payment = payload.principal * (r * (1 + r) ** n) / ((1 + r) ** n - 1)
    total_payment = monthly_payment * n
    total_interest = total_payment - payload.principal
    return {
        "monthly_payment": round(monthly_payment, 2),
        "total_payment": round(total_payment, 2),
        "total_interest": round(total_interest, 2),
    }


@router.post("/calculators/savings")
def calculate_savings(payload: SavingsCalcRequest):
    r = (payload.annual_rate / 100.0) / 12.0
    balance = payload.initial_deposit
    for _ in range(payload.months):
        balance = (balance + payload.monthly_contribution) * (1 + r)
    total_contributed = payload.initial_deposit + (payload.monthly_contribution * payload.months)
    interest_earned = balance - total_contributed
    return {
        "final_balance": round(balance, 2),
        "total_contributed": round(total_contributed, 2),
        "interest_earned": round(interest_earned, 2),
    }
