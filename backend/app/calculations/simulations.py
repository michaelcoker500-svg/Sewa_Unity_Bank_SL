"""Educational monthly illustrations; round outputs, not intermediate balances."""
from decimal import Decimal, ROUND_HALF_UP, localcontext


def money(value):
    return float(value.quantize(Decimal('0.01'), rounding=ROUND_HALF_UP))


def loan(principal, annual_rate, months):
    with localcontext() as context:
        context.prec = 40
        p, rate = Decimal(str(principal)), Decimal(str(annual_rate)) / 1200
        payment = p / months if rate == 0 else p * rate / (1 - (1 + rate) ** -months)
        total = payment * months
        return dict(monthly_payment=money(payment), total_payment=money(total),
                    total_interest=money(total - p), calculation_version='monthly-v1',
                    assumptions='Monthly equal payments; no fees; half-up cents; totals use unrounded payments.')


def savings(initial, monthly, annual_rate, months):
    with localcontext() as context:
        context.prec = 40
        balance, contribution = Decimal(str(initial)), Decimal(str(monthly))
        rate = Decimal(str(annual_rate)) / 1200
        invested = balance
        projections = []
        for month in range(1, months + 1):
            balance = (balance + contribution) * (1 + rate)
            invested += contribution
            if month % 12 == 0 or month == months:
                projections.append(dict(year=month / 12, balance=money(balance), invested=money(invested)))
        return dict(final_balance=money(balance), total_contributed=money(invested),
                    interest_earned=money(balance - invested), projections=projections,
                    calculation_version='monthly-v1', assumptions='Start-of-month contributions; monthly compounding; no fees or taxes; half-up cents.')
