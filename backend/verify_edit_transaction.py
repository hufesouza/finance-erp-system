import urllib.request
import urllib.parse
import json

BASE_URL = "http://localhost:8000"
LOGIN_DATA = urllib.parse.urlencode({"username": "hufesouza@gmail.com", "password": "Pedra173928*01"}).encode()

def get_token():
    req = urllib.request.Request(f"{BASE_URL}/auth/token", data=LOGIN_DATA, method="POST")
    with urllib.request.urlopen(req) as res:
        return json.loads(res.read())["access_token"]

def create_account(token, name, initial_balance):
    # Check if exists
    req = urllib.request.Request(f"{BASE_URL}/accounts/", method="GET")
    req.add_header("Authorization", f"Bearer {token}")
    with urllib.request.urlopen(req) as res:
        accounts = json.loads(res.read())
        for acc in accounts:
            if acc["name"] == name:
                return acc
    
    # Create
    data = json.dumps({
        "name": name,
        "type": "checking",
        "balance": initial_balance,
    }).encode()
    req = urllib.request.Request(f"{BASE_URL}/accounts/", data=data, method="POST")
    req.add_header("Authorization", f"Bearer {token}")
    req.add_header("Content-Type", "application/json")
    with urllib.request.urlopen(req) as res:
        return json.loads(res.read())

def create_transaction(token, account_id, amount, t_type):
    data = json.dumps({
        "date": "2025-01-01",
        "description": "Original Tx",
        "amount": amount,
        "category": "Test",
        "type": t_type,
        "account_id": account_id,
        "is_recurring": False
    }).encode()
    req = urllib.request.Request(f"{BASE_URL}/transactions/", data=data, method="POST")
    req.add_header("Authorization", f"Bearer {token}")
    req.add_header("Content-Type", "application/json")
    with urllib.request.urlopen(req) as res:
        return json.loads(res.read())

def update_transaction(token, tx_id, account_id, new_amount, new_type):
    data = json.dumps({
        "date": "2025-01-01",
        "description": "Updated Tx",
        "amount": new_amount,
        "category": "Updated Cat",
        "type": new_type,
        "account_id": account_id,
        "is_recurring": False
    }).encode()
    req = urllib.request.Request(f"{BASE_URL}/transactions/{tx_id}", data=data, method="PUT")
    req.add_header("Authorization", f"Bearer {token}")
    req.add_header("Content-Type", "application/json")
    with urllib.request.urlopen(req) as res:
        return json.loads(res.read())

def get_account(token, account_id):
    req = urllib.request.Request(f"{BASE_URL}/accounts/", method="GET")
    req.add_header("Authorization", f"Bearer {token}")
    with urllib.request.urlopen(req) as res:
        accounts = json.loads(res.read())
        for acc in accounts:
            if acc["id"] == account_id:
                return acc
    return None

def run_test():
    try:
        token = get_token()
        
        # Cleanup
        print("Clearing all transactions...")
        req = urllib.request.Request(f"{BASE_URL}/transactions/all", method="DELETE")
        req.add_header("Authorization", f"Bearer {token}")
        urllib.request.urlopen(req)

        # Setup Account (Balance 1000)
        print("Setting up account...")
        acc = create_account(token, "Edit Test Acc", 1000.0)
        acc_id = acc["id"]
        
        # 1. Create Expense $100 -> Balance should be 900
        print("Creating Expense $100...")
        tx = create_transaction(token, acc_id, 100.0, "expense")
        acc = get_account(token, acc_id)
        print(f"Balance after creation: {acc['balance']} (Expected: 900.0)")
        if acc['balance'] != 900.0: print("FAIL: Initial balance incorrect")

        # 2. Update to Expense $200 -> Balance should be 800 (1000 - 200)
        #    Logic: Revert -100 (back to 1000), Apply -200 (to 800)
        print("Updating to Expense $200...")
        update_transaction(token, tx['id'], acc_id, 200.0, "expense")
        acc = get_account(token, acc_id)
        print(f"Balance after update: {acc['balance']} (Expected: 800.0)")
        if acc['balance'] == 800.0: print("SUCCESS: Balance updated correctly.")
        else: print(f"FAIL: Balance incorrect. Got {acc['balance']}")

    except Exception as e:
        print(f"Error: {e}")
        try:
             if hasattr(e, 'read'): print(e.read().decode())
        except: pass

if __name__ == "__main__":
    run_test()
