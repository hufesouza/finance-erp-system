from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.orm import Session
from .. import database, models, auth
from pydantic import BaseModel
from datetime import datetime
from typing import Optional
import pandas as pd
import io
import traceback
from fastapi.responses import JSONResponse

router = APIRouter(prefix="/transactions", tags=["transactions"])

class TransactionCreate(BaseModel):
    date: datetime
    description: str
    amount: float
    category: str
    type: str
    account_id: Optional[int] = None # Link to account
    is_recurring: bool = False
    installments: Optional[int] = None

class TransactionResponse(TransactionCreate):
    id: int
    user_id: int
    class Config:
        orm_mode = True

from sqlalchemy import extract, or_

@router.get("/", response_model=list[TransactionResponse])
def get_transactions(
    skip: int = 0, 
    limit: int = 100, 
    category: Optional[str] = None,
    search: Optional[str] = None,
    month: Optional[int] = None,
    year: Optional[int] = None,
    user: models.User = Depends(auth.get_current_user), 
    db: Session = Depends(database.get_db)
):
    query = db.query(models.Transaction).filter(models.Transaction.user_id == user.id)
    
    if category and category != 'All':
        query = query.filter(models.Transaction.category == category)
        
    if search:
        search_filter = f"%{search}%"
        query = query.filter(
            or_(
                models.Transaction.description.ilike(search_filter),
                models.Transaction.category.ilike(search_filter)
            )
        )
        
    if month:
        query = query.filter(extract('month', models.Transaction.date) == month)
        
    if year:
        query = query.filter(extract('year', models.Transaction.date) == year)
        
    transactions = query.order_by(models.Transaction.date.desc()).offset(skip).limit(limit).all()
    return transactions

@router.post("/", response_model=TransactionResponse)
def create_transaction(
    transaction: TransactionCreate, 
    user: models.User = Depends(auth.get_current_user), 
    db: Session = Depends(database.get_db)
):
    # logic to update account balance
    now = datetime.utcnow()
    
    installments_count = transaction.installments if (transaction.installments and transaction.installments > 1) else 1
    
    created_transactions = []
    
    for i in range(installments_count):
        # Calculate Date
        # Use simple month increment logic or pandas since we have it
        base_date = transaction.date
        # Add 'i' months
        # Logical approach: year + (month+i-1)//12, (month+i-1)%12 + 1
        # Or just use pandas since it is imported
        new_date = base_date + pd.DateOffset(months=i)
        new_date = new_date.to_pydatetime()
        
        t_data = transaction.dict()
        t_data['date'] = new_date
        t_data['installments'] = installments_count
        t_data['installment_number'] = i + 1
        
        # If installments, divide amount? 
        # Usually user enters "Total Amount" and says "12 installments". 
        # So we should divide. Or user enters "Installment Amount"?
        # Let's assume User enters TOTAL Amount.
        if installments_count > 1:
            t_data['amount'] = transaction.amount / installments_count
        
        # Balance Update Logic
        # Update balance ONLY if date <= now (i.e. it's effective)
        # For Credit Cards, usually the limit is hit immediately, but the "Balance to Pay" comes monthly.
        # We stick to Plan: Only first one (or past ones) affect balance.
        
        db_transaction = models.Transaction(**t_data, user_id=user.id)
        db.add(db_transaction)
        created_transactions.append(db_transaction)
        
        if transaction.account_id and new_date <= now:
            account = db.query(models.Account).filter(models.Account.id == transaction.account_id, models.Account.user_id == user.id).first()
            if account:
                if transaction.type == 'income':
                    account.balance += t_data['amount']
                else:
                    account.balance -= t_data['amount']
                db.add(account)

    db.commit()
    for t in created_transactions:
        db.refresh(t)
        
    return created_transactions[0] # Return the first one as response

@router.post("/upload")
async def upload_csv(
    file: UploadFile = File(...), 
    account_id: Optional[int] = Form(None), 
    user: models.User = Depends(auth.get_current_user), 
    db: Session = Depends(database.get_db)
):
    try:
        logs = []
        
        # Helper: Auto-Categorize
        def categorize_transaction(desc: str) -> str:
            desc = desc.lower()
            rules = {
                'transport': ['uber', 'bolt', 'taxi', 'lyft'],
                'food': ['ifood', 'restaurant', 'mcdonalds', 'burger', 'pizza', 'starbucks', 'cafe'],
                'groceries': ['market', 'supermarket', 'tesco', 'pingo doce', 'aldi', 'lidl'],
                'shopping': ['amazon', 'ebay', 'aliexpress', 'zara', 'h&m'],
                'utilities': ['vodafone', 'meo', 'nos', 'edp', 'water', 'gas'],
                'entertainment': ['netflix', 'spotify', 'cinema', 'movie'],
                'travel': ['ryanair', 'airbnb', 'booking', 'flight', 'hotel']
            }
            for cat, keywords in rules.items():
                for kw in keywords:
                    if kw in desc:
                        return cat.title()
            return 'General'

        if not file.filename.endswith('.csv'):
            raise HTTPException(status_code=400, detail="Invalid file format")
        
        contents = await file.read()
        decoded = contents.decode('utf-8')
        csv_file = io.StringIO(decoded)
        
        try:
            df = pd.read_csv(csv_file)
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Invalid CSV: {str(e)}")
            
        account = None
        is_credit_card = False
        if account_id:
            account = db.query(models.Account).filter(models.Account.id == account_id).first()
            if account and account.type == 'credit_card':
                is_credit_card = True

        # Normalize headers
        df.columns = [c.strip().lower() for c in df.columns]
        
        col_map = {
            'date': ['date', 'started date', 'completed date', 'transaction date', 'posting date'],
            'amount': ['amount', 'value', 'amount (eur)', 'cost', 'fee'],
            'description': ['description', 'details', 'memo', 'reference'],
            'category': ['category'],
            'type': ['type']
        }
        
        def get_val(row, key_type):
            for candidate in col_map.get(key_type, []):
                if candidate in row:
                    return row[candidate]
            return None

        count = 0
        for _, row in df.iterrows():
            try:
                date_raw = get_val(row, 'date')
                if not date_raw: continue 
                date_val = pd.to_datetime(date_raw).to_pydatetime()
                
                amount_raw = get_val(row, 'amount')
                if amount_raw is None: continue
                
                if isinstance(amount_raw, str):
                     amount_raw = amount_raw.replace('€', '').replace('$', '').replace(',', '')
                
                amt = float(amount_raw)
                desc = get_val(row, 'description') or "No Description"
                
                # Determine Type
                t_type = 'expense'
                final_amount = abs(amt)
                
                # Credit Card Logic
                if is_credit_card:
                    if amt > 0:
                        t_type = 'income' # Treated as Payment/Transfer
                        desc = f"Payment: {desc}"
                    else:
                        t_type = 'expense'
                else:
                    # Standard Logic
                    type_raw = get_val(row, 'type')
                    if type_raw and isinstance(type_raw, str):
                         t_clean = type_raw.lower()
                         if t_clean in ['income', 'credit']: t_type = 'income'
                         elif t_clean in ['expense', 'debit']: t_type = 'expense'
                         else: t_type = 'income' if amt >= 0 else 'expense'
                    else:
                         t_type = 'income' if amt >= 0 else 'expense'
                
                # Auto-Categorization
                category = get_val(row, 'category')
                if not category or pd.isna(category):
                    category = categorize_transaction(desc)

                t = models.Transaction(
                    date=date_val,
                    description=desc,
                    amount=final_amount,
                    category=category,
                    type=t_type,
                    user_id=user.id,
                    account_id=account_id
                )
                
                db.add(t)
                
                if account:
                    if t.type == 'income':
                        account.balance += t.amount
                    else:
                        account.balance -= t.amount
                    db.add(account)
                
                count += 1
            except Exception as e:
                logs.append(f"Error processing row: {e}")
                continue
                
        db.commit()
        return {"message": f"Imported {count} transactions", "debug_logs": logs}
    except Exception as e:
        print(traceback.format_exc())
        return JSONResponse(status_code=500, content={"error": str(e), "trace": traceback.format_exc()})

@router.delete("/all")
def delete_all_transactions(
    user: models.User = Depends(auth.get_current_user), 
    db: Session = Depends(database.get_db)
):
    # Fetch all user transactions
    transactions = db.query(models.Transaction).filter(models.Transaction.user_id == user.id).all()
    
    count = 0
    for transaction in transactions:
        # Revert account balance change if linked
        if transaction.account_id:
            account = db.query(models.Account).filter(models.Account.id == transaction.account_id).first()
            if account:
                if transaction.type == 'income':
                    account.balance -= transaction.amount
                else:
                    account.balance += transaction.amount
                db.add(account)
        
        db.delete(transaction)
        count += 1
        
    db.commit()
    return {"message": f"Deleted {count} transactions and reverted balances."}

@router.put("/{transaction_id}", response_model=TransactionResponse)
def update_transaction(
    transaction_id: int,
    transaction: TransactionCreate, # Re-uses Create schema
    user: models.User = Depends(auth.get_current_user), 
    db: Session = Depends(database.get_db)
):
    # 1. Fetch existing
    db_transaction = db.query(models.Transaction).filter(models.Transaction.id == transaction_id, models.Transaction.user_id == user.id).first()
    if not db_transaction:
        raise HTTPException(status_code=404, detail="Transaction not found")
    
    # 2. Revert Old Balance
    if db_transaction.account_id:
        old_account = db.query(models.Account).filter(models.Account.id == db_transaction.account_id).first()
        if old_account:
            # Reverse logic: if it was income, we subtract. if expense, we add.
            if db_transaction.type == 'income':
                old_account.balance -= db_transaction.amount
            else:
                old_account.balance += db_transaction.amount
            db.add(old_account)

    # 3. Update Fields
    db_transaction.date = transaction.date
    db_transaction.description = transaction.description
    db_transaction.amount = transaction.amount
    db_transaction.category = transaction.category
    db_transaction.type = transaction.type
    db_transaction.account_id = transaction.account_id
    db_transaction.is_recurring = transaction.is_recurring
    # Installment logic usually not editable this way, but we keep simple for now
    
    # 4. Apply New Balance
    # Note: If account changed, we must fetch new account. If same, we fetch again or use old_account object if ID matches
    if transaction.account_id:
        new_account = db.query(models.Account).filter(models.Account.id == transaction.account_id).first()
        if new_account:
            if transaction.type == 'income':
                new_account.balance += transaction.amount
            else:
                new_account.balance -= transaction.amount
            db.add(new_account)
            
    db.commit()
    db.refresh(db_transaction)
    return db_transaction

@router.delete("/{transaction_id}")
def delete_transaction(
    transaction_id: int, 
    user: models.User = Depends(auth.get_current_user), 
    db: Session = Depends(database.get_db)
):
    transaction = db.query(models.Transaction).filter(models.Transaction.id == transaction_id, models.Transaction.user_id == user.id).first()
    if not transaction:
        raise HTTPException(status_code=404, detail="Transaction not found")
    
    # Revert account balance change if linked
    if transaction.account_id:
        account = db.query(models.Account).filter(models.Account.id == transaction.account_id).first()
        if account:
            if transaction.type == 'income':
                account.balance -= transaction.amount
            else:
                account.balance += transaction.amount
            db.add(account) # Explicitly mark as modified
    
    db.delete(transaction)
    db.commit()
    return {"message": "Transaction deleted"}
