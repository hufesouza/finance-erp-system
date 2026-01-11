from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from .. import database, models, auth
from pydantic import BaseModel
from typing import Optional

router = APIRouter(prefix="/accounts", tags=["accounts"])

class AccountCreate(BaseModel):
    name: str
    type: str # 'bank', 'credit_card', 'investment'
    balance: float = 0.0
    credit_limit: Optional[float] = None
    closing_day: Optional[int] = None
    due_day: Optional[int] = None

class AccountResponse(AccountCreate):
    id: int
    user_id: int
    class Config:
        orm_mode = True

@router.get("/", response_model=list[AccountResponse])
def get_accounts(user: models.User = Depends(auth.get_current_user), db: Session = Depends(database.get_db)):
    return user.accounts

@router.post("/", response_model=AccountResponse)
def create_account(account: AccountCreate, user: models.User = Depends(auth.get_current_user), db: Session = Depends(database.get_db)):
    db_account = models.Account(**account.dict(), user_id=user.id)
    db.add(db_account)
    db.commit()
    db.refresh(db_account)
    return db_account

@router.delete("/{account_id}")
def delete_account(account_id: int, user: models.User = Depends(auth.get_current_user), db: Session = Depends(database.get_db)):
    account = db.query(models.Account).filter(models.Account.id == account_id, models.Account.user_id == user.id).first()
    if not account:
        raise HTTPException(status_code=404, detail="Account not found")
    
    # Manually delete transactions linked to this account first (simulate cascade)
    db.query(models.Transaction).filter(models.Transaction.account_id == account_id).delete()
    
    db.delete(account)
    db.commit()
    return {"message": "Account deleted"}
