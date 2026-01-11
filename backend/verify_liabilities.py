import urllib.request
import urllib.parse
import json
import datetime

BASE_URL = "http://localhost:8000"
LOGIN_DATA = urllib.parse.urlencode({"username": "hufesouza@gmail.com", "password": "Pedra173928*01"}).encode()

def get_token():
    req = urllib.request.Request(f"{BASE_URL}/auth/token", data=LOGIN_DATA, method="POST")
    with urllib.request.urlopen(req) as res:
        return json.loads(res.read())["access_token"]

def create_installment_tx(token):
    # iPhone purchase: 1200 spread over 12 months
    tx_data = {
        "date": datetime.datetime.now().isoformat(),
        "description": "iPhone 16 Pro",
        "amount": 1200.0,
        "category": "Electronics",
        "type": "expense",
        "installments": 12,
        "is_recurring": True # or implied by installments
    }
    data = json.dumps(tx_data).encode()
    req = urllib.request.Request(f"{BASE_URL}/transactions/", data=data, method="POST")
    req.add_header("Authorization", f"Bearer {token}")
    req.add_header("Content-Type", "application/json")
    
    with urllib.request.urlopen(req) as res:
        return json.loads(res.read())

def check_liabilities(token):
    req = urllib.request.Request(f"{BASE_URL}/analytics/liabilities", method="GET")
    req.add_header("Authorization", f"Bearer {token}")
    with urllib.request.urlopen(req) as res:
        data = json.loads(res.read())
        print("Liabilities Data:")
        print(json.dumps(data, indent=2))
        
        # Check projections
        projections = data.get("projections", [])
        iphone_months = [p for p in projections if "iPhone 16 Pro" in p["details"]]
        print(f"iPhone In Projections (Count): {len(iphone_months)}")
        if len(iphone_months) >= 3:
             print("SUCCESS: Installments projected correctly.")
        else:
             print("FAIL: Installments not found in projections.")

try:
    print("Getting Token...")
    token = get_token()
    print("Creating Installment Transaction...")
    create_installment_tx(token)
    print("Checking Liabilities Analytics...")
    check_liabilities(token)
except Exception as e:
    print(f"Error: {e}")
    try:
        if hasattr(e, 'read'):
            print(e.read().decode())
    except: pass
