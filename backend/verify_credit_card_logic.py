import urllib.request
import urllib.parse
import json
import io

BASE_URL = "http://localhost:8000"
LOGIN_DATA = urllib.parse.urlencode({"username": "hufesouza@gmail.com", "password": "Pedra173928*01"}).encode()

def get_token():
    req = urllib.request.Request(f"{BASE_URL}/auth/token", data=LOGIN_DATA, method="POST")
    with urllib.request.urlopen(req) as res:
        return json.loads(res.read())["access_token"]

def create_cc_account(token):
    # Check if exists or create
    req = urllib.request.Request(f"{BASE_URL}/accounts/", method="GET")
    req.add_header("Authorization", f"Bearer {token}")
    with urllib.request.urlopen(req) as res:
        accounts = json.loads(res.read())
        for acc in accounts:
            if acc["name"] == "Test CC Logic":
                return acc["id"]
    
    # Create
    data = json.dumps({
        "name": "Test CC Logic",
        "type": "credit_card",
        "balance": 0.0,
        "credit_limit": 1000.0,
        "closing_day": 1,
        "due_day": 10
    }).encode()
    req = urllib.request.Request(f"{BASE_URL}/accounts/", data=data, method="POST")
    req.add_header("Authorization", f"Bearer {token}")
    req.add_header("Content-Type", "application/json")
    with urllib.request.urlopen(req) as res:
        return json.loads(res.read())["id"]

def upload_cc_csv(token, account_id):
    # CSV Content:
    # date,description,amount
    # 2025-01-01,Uber Trip,-10.00
    # 2025-01-02,Payment Received,50.00
    # 2025-01-03,Unknown Expense,-20.00
    
    csv_content = """date,description,amount
2025-01-01,Uber Trip,-10.00
2025-01-02,CC Payment from Bank,50.00
2025-01-03,Unknown Expense,-20.00"""
    
    boundary = '----WebKitFormBoundary7MA4YWxkTrZu0gW'
    data = []
    data.append(f'--{boundary}')
    data.append('Content-Disposition: form-data; name="file"; filename="test_cc.csv"')
    data.append('Content-Type: text/csv')
    data.append('')
    data.append(csv_content)
    data.append(f'--{boundary}')
    data.append('Content-Disposition: form-data; name="account_id"')
    data.append('')
    data.append(str(account_id))
    data.append(f'--{boundary}--')
    data.append('')
    
    body = '\r\n'.join(data).encode('utf-8')
    req = urllib.request.Request(f"{BASE_URL}/transactions/upload", data=body, method="POST")
    req.add_header("Authorization", f"Bearer {token}")
    req.add_header("Content-Type", f"multipart/form-data; boundary={boundary}")
    
    with urllib.request.urlopen(req) as res:
        print("Upload Response:", res.read().decode())

def verify_transactions(token):
    # Get transactions and check logic
    req = urllib.request.Request(f"{BASE_URL}/transactions/?search=Uber", method="GET")
    req.add_header("Authorization", f"Bearer {token}")
    with urllib.request.urlopen(req) as res:
        txs = json.loads(res.read())
        print(f"Checking Uber (Auto-Cat): Found {len(txs)}")
        if len(txs) > 0:
            t = txs[0]
            print(f"  Category: {t['category']} (Expected: Transport)")
            print(f"  Type: {t['type']} (Expected: expense)")
            if t['category'] == 'Transport': print("  SUCCESS: Auto-Cat worked.")
            else: print("  FAIL: Auto-Cat failed.")

    req = urllib.request.Request(f"{BASE_URL}/transactions/?search=Payment", method="GET")
    req.add_header("Authorization", f"Bearer {token}")
    with urllib.request.urlopen(req) as res:
        txs = json.loads(res.read())
        print(f"Checking Payment (Positive Amount): Found {len(txs)}")
        if len(txs) > 0:
            t = txs[0]
            print(f"  Type: {t['type']} (Expected: income/payment)")
            # Note: Logic sets Positive on CreditCard to 'income' (Transfer)
            if t['type'] == 'income': print("  SUCCESS: Positive amount treated as Income/Payment.")
            else: print("  FAIL: Positive amount treated as Expense.")

try:
    token = get_token()
    
    # Clear previous data
    print("Clearing all transactions...")
    req = urllib.request.Request(f"{BASE_URL}/transactions/all", method="DELETE")
    req.add_header("Authorization", f"Bearer {token}")
    with urllib.request.urlopen(req) as res:
        print(f"Clear Result: {json.loads(res.read())}")

    print("Getting/Creating CC Account...")
    acc_id = create_cc_account(token)
    print(f"Account ID: {acc_id}")
    
    print("Uploading CSV...")
    upload_cc_csv(token, acc_id)
    
    print("Verifying Logic...")
    verify_transactions(token)

except Exception as e:
    print(f"Error: {e}")
    try:
        if hasattr(e, 'read'): print(e.read().decode())
    except: pass
