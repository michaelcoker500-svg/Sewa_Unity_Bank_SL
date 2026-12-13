import sys
import unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'backend'))
from app.calculations.simulations import loan, savings
from app.api.routes import LoanCalcRequest, SavingsCalcRequest
from pydantic import ValidationError


class CalculatorTests(unittest.TestCase):
    def test_zero_rate(self):
        self.assertEqual(loan(1200, 0, 12)['monthly_payment'], 100)
        self.assertEqual(savings(100, 10, 0, 12)['final_balance'], 220)

    def test_rounding(self):
        self.assertEqual(loan(100, 0, 3)['monthly_payment'], 33.33)
        self.assertEqual(loan(100, 0, 3)['total_payment'], 100)
        self.assertEqual(savings(100, 10, 12, 1)['final_balance'], 111.1)

    def test_positive_interest_and_assumptions(self):
        result = loan(1000, 12, 12)
        self.assertEqual(result['monthly_payment'], 88.85)
        self.assertEqual(result['total_payment'], 1066.19)
        self.assertEqual(result['total_interest'], 66.19)
        self.assertIn('no fees', result['assumptions'])
        savings_result = savings(100, 10, 12, 2)
        self.assertEqual(savings_result['final_balance'], 122.31)
        self.assertEqual(savings_result['total_contributed'], 120)
        self.assertEqual(savings_result['interest_earned'], 2.31)
        self.assertIn('Start-of-month', savings_result['assumptions'])
        self.assertEqual(savings_result['projections'][-1]['balance'], 122.31)

    def test_validation(self):
        for principal in (-1, 0, 1e20, float('inf')):
            with self.assertRaises(ValidationError):
                LoanCalcRequest(principal=principal, annual_rate=10, months=12)
        with self.assertRaises(ValidationError):
            SavingsCalcRequest(initial_deposit=0, monthly_contribution=0, annual_rate=0, months=0)
