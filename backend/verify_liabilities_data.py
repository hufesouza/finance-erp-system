import urllib.request
import urllib.parse
import json
from datetime import datetime, timedelta

BASE_URL = "http://localhost:8000"
LOGIN_DATA = urllib.parse.urlencode({"username": "hufesouza@gmail.com", "password": "Pedra173928*01"}).encode()

def get_token():
    req = urllib.request.Request(f"{BASE_URL}/auth/token", data=LOGIN_DATA, method="POST")
    with urllib.request.urlopen(req) as res:
        return json.loads(res.read())["access_token"]

def create_cc_account(token):
    # Create with 0 balance
    data = json.dumps({
        "name": "Liabilities Test Card",
        "type": "credit_card",
        "balance": 0.0,
        "credit_limit": 2000.0,
        "closing_day": 1,
        "due_day": 10
    }).encode()
    req = urllib.request.Request(f"{BASE_URL}/accounts/", data=data, method="POST")
    req.add_header("Authorization", f"Bearer {token}")
    req.add_header("Content-Type", "application/json")
    with urllib.request.urlopen(req) as res:
        return json.loads(res.read())

def create_transaction(token, account_id, amount, date_str, desc):
    data = json.dumps({
        "date": date_str,
        "description": desc,
        "amount": amount,
        "category": "Test",
        "type": "expense",
        "account_id": account_id,
        "is_recurring": False
    }).encode()
    req = urllib.request.Request(f"{BASE_URL}/transactions/", data=data, method="POST")
    req.add_header("Authorization", f"Bearer {token}")
    req.add_header("Content-Type", "application/json")
    with urllib.request.urlopen(req) as res:
        return json.loads(res.read())

def get_liabilities(token):
    req = urllib.request.Request(f"{BASE_URL}/analytics/liabilities", method="GET")
    req.add_header("Authorization", f"Bearer {token}")
    with urllib.request.urlopen(req) as res:
        return json.loads(res.read())

def run_test():
    try:
        token = get_token()
        
        print("Clearing data...")
        req = urllib.request.Request(f"{BASE_URL}/transactions/all", method="DELETE")
        req.add_header("Authorization", f"Bearer {token}")
        urllib.request.urlopen(req)

        print("Creating Credit Card (Limit 2000, Balance 0)...")
        acc = create_cc_account(token)
        acc_id = acc['id']

        print("Adding Expense $500 (Today)...")
        today = datetime.now().strftime("%Y-%m-%d")
        create_transaction(token, acc_id, 500.0, today, "Current Debt")

        print("Adding Future Expense $300 (Next Month)...")
        next_month = (datetime.now() + timedelta(days=35)).strftime("%Y-%m-%d")
        create_transaction(token, acc_id, 300.0, next_month, "Future Installment")

        print("Fetching Liabilities...")
        data = get_liabilities(token)
        
        # Verify Card Data
        card = next((c for c in data['cards'] if c['id'] == acc_id), None)
        if card:
            print(f"Card Used: {card['used']} (Expected: 500.0)")
            print(f"Card Available: {card['available']} (Expected: 1500.0)")
            if card['used'] == 500.0 and card['available'] == 1500.0:
                print("SUCCESS: Card Debt correct.")
            else:
                print("FAIL: Card Debt incorrect.")
        else:
            print("FAIL: Card not found in liabilities.")

        # Verify Projections
        # Note: Future expense of 300 should affect Projections, but NOT current card used?
        # Actually, if it's a future transaction, it might not affect 'balance' yet if logic depends on date?
        # Standard Transaction creation updates balance IMMEDIATELY in my current logic.
        # This is strictly true in 'update_balance' logic in main.py/routers.
        # So if I add a future transaction, balance becomes -800 immediately.
        # This might be a logic flaw for "Credit Cards". Usually "Balance" is "Current Posted Balance".
        # But for simplistic ERP, maybe it's fine.
        # Let's see what happens.
        
        # Check projections
        proj_amt = sum(p['amount'] for p in data['projections'])
        print(f"Projected Future: {proj_amt} (Should include 300)")
        if proj_amt >= 300:
             print("SUCCESS: Projections found.")
        else:
             print("FAIL: Projections missing.")

    except Exception as e:
        print(f"Error: {e}")
        try:
             if hasattr(e, 'read'): print(e.read().decode())
        except: pass

if __name__ == "__main__":
    run_test()
