from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from .. import database, models, auth
from datetime import datetime

router = APIRouter(prefix="/analytics", tags=["analytics"])

@router.get("/dashboard")
def get_dashboard_stats(user: models.User = Depends(auth.get_current_user), db: Session = Depends(database.get_db)):
    # Calculate Net Worth (Sum of all account balances)
    # Note: For Credit Cards, balance is usually positive in DB? 
    # Conventions:
    # Bank Account: Positive balance = Asset.
    # Credit Card: Positive balance = Debt? Or Negative?
    # Let's assume user enters debt as negative or we handle type.
    # Usually: Bank (1000) + Credit Card (-500) = Net Worth 500.
    
    accounts = user.accounts
    net_worth = sum(acc.balance for acc in accounts)
    
    # Calculate Month Stats
    now = datetime.utcnow()
    start_of_month = datetime(now.year, now.month, 1)
    
    transactions = db.query(models.Transaction).filter(
        models.Transaction.user_id == user.id,
        models.Transaction.date >= start_of_month
    ).all()
    
    revenue = sum(t.amount for t in transactions if t.type == 'income')
    expenses = sum(t.amount for t in transactions if t.type == 'expense')
    net_result = revenue - expenses
    
    # Mock comparisons for now (or calculate previous month)
    
    return {
        "net_worth": net_worth,
        "net_result": net_result,
        "total_revenue": revenue,
        "total_expenses": expenses
    }

@router.get("/dre")
def get_dre_stats(user: models.User = Depends(auth.get_current_user), db: Session = Depends(database.get_db)):
    # Group by category
    transactions = db.query(models.Transaction).filter(models.Transaction.user_id == user.id).all()
    
    revenue_breakdown = {}
    fixed_expenses = {}
    variable_expenses = {}
    
    # Simple logic: positive = revenue, negative = expense
    # We need a way to classify 'Fixed' vs 'Variable'. 
    # For now, let's just group by category and separate by type.
    
    for t in transactions:
        if t.type == 'income':
            revenue_breakdown[t.category] = revenue_breakdown.get(t.category, 0) + t.amount
        else:
            # Heuristic for demo: 'Rent', 'Internet', 'Insurance' = Fixed
            if t.category.lower() in ['rent', 'internet', 'insurance', 'utilities', 'mortgage']:
                fixed_expenses[t.category] = fixed_expenses.get(t.category, 0) + t.amount
            else:
                variable_expenses[t.category] = variable_expenses.get(t.category, 0) + t.amount
                
    return {
        "revenue": revenue_breakdown,
        "fixed_expenses": fixed_expenses,
        "variable_expenses": variable_expenses,
        "total_revenue": sum(revenue_breakdown.values()),
        "total_fixed": sum(fixed_expenses.values()),
        "total_variable": sum(variable_expenses.values())
    }

@router.get("/liabilities")
def get_liabilities_stats(user: models.User = Depends(auth.get_current_user), db: Session = Depends(database.get_db)):
    # 1. Credit Cards status
    # Assuming 'credit_card' or 'Bank' with credit_limit > 0
    accounts = db.query(models.Account).filter(
        models.Account.user_id == user.id, 
        models.Account.credit_limit > 0
    ).all()
    
    cards_data = []
    total_limit = 0
    total_used = 0
    
    for acc in accounts:
        # Balance is usually negative for debt in our logic? 
        # Or positive? 
        # verify_native.py showed balance went NEGATIVE (-977).
        # So Debt = abs(balance) if balance < 0.
        used = abs(acc.balance) if acc.balance < 0 else 0
        limit = acc.credit_limit or 0
        available = limit - used
        
        cards_data.append({
            "id": acc.id,
            "name": acc.name,
            "limit": limit,
            "used": used,
            "available": available,
            "utilization": (used / limit * 100) if limit > 0 else 0
        })
        total_limit += limit
        total_used += used
        
    # 2. Projected Installments (Future Expenses)
    now = datetime.utcnow()
    future_txs = db.query(models.Transaction).filter(
        models.Transaction.user_id == user.id,
        models.Transaction.date > now,
        models.Transaction.type == 'expense'
    ).order_by(models.Transaction.date.asc()).all()
    
    # Group by Month (YYYY-MM)
    projections = {}
    
    for t in future_txs:
        month_key = t.date.strftime("%Y-%m") # 2025-02
        if month_key not in projections:
            projections[month_key] = {"amount": 0.0, "details": []}
        
        projections[month_key]["amount"] += t.amount
        # Add details if needed, maybe top 3?
        projections[month_key]["details"].append(t.description)

    # Convert to list
    projections_list = []
    for month, data in projections.items():
        # Format month name
        dt = datetime.strptime(month, "%Y-%m")
        month_name = dt.strftime("%B %Y")
        
        # Deduplicate details or just show count
        details_txt = ", ".join(list(set(data["details"]))[:3])
        if len(data["details"]) > 3:
            details_txt += "..."
            
        projections_list.append({
            "month": month_name,
            "amount": data["amount"],
            "details": details_txt
        })
        
    return {
        "cards": cards_data,
        "total_debt": total_used,
        "total_limit": total_limit,
        "utilization_overall": (total_used / total_limit * 100) if total_limit > 0 else 0,
        "projections": projections_list
    }

@router.get("/assets")
def get_assets_stats(user: models.User = Depends(auth.get_current_user), db: Session = Depends(database.get_db)):
    accounts = user.accounts
    
    liquid_types = ['checking', 'savings', 'investment', 'cash', 'bank']
    fixed_types = ['real_estate', 'vehicle', 'asset_other', 'other']
    liability_types = ['credit_card', 'loan', 'mortgage'] # Mortgage is liability, Real Estate is Asset
    
    liquid_assets = []
    fixed_assets = []
    
    total_liquid = 0
    total_fixed = 0
    
    for acc in accounts:
        # Normalize type
        atype = acc.type.lower().strip()
        
        # Determine classification
        # Note: Even if it's 'checking', if balance is negative, it reduces Net Worth, but is it an "Asset"? 
        # Usually we list it as an Asset account with negative value, or move to liabilities.
        # For simplicity, we list under its type.
        
        if atype in liquid_types:
            liquid_assets.append({
                "id": acc.id,
                "name": acc.name,
                "type": acc.type,
                "balance": acc.balance
            })
            total_liquid += acc.balance
        elif atype in fixed_types:
            fixed_assets.append({
                "id": acc.id,
                "name": acc.name,
                "type": acc.type,
                "balance": acc.balance
            })
            total_fixed += acc.balance
            
    # Calculate Net Worth
    # Net Worth = All Assets - All Liabilities
    # Since our system stores debts as negative balance (mostly), sum() works.
    # UNLESS current credit card implementation stores positive as debt?
    # Checked Verify Logic:
    #   "Credit Cards status... verify_native.py showed balance went NEGATIVE (-977)."
    #   "Credit Card CSV... Positive=Payment, Negative=Expense."
    # So Debt is Negative.
    # Thus, Sum of all accounts = Net Worth.
    
    net_worth = sum(acc.balance for acc in accounts)
    
    return {
        "net_worth": net_worth,
        "liquid_total": total_liquid,
        "fixed_total": total_fixed,
        "liquid_assets": liquid_assets,
        "fixed_assets": fixed_assets
    }
