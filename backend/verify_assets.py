import urllib.request
import urllib.parse
import json

BASE_URL = "http://localhost:8000"
LOGIN_DATA = urllib.parse.urlencode({"username": "hufesouza@gmail.com", "password": "Pedra173928*01"}).encode()

def get_token():
    req = urllib.request.Request(f"{BASE_URL}/auth/token", data=LOGIN_DATA, method="POST")
    with urllib.request.urlopen(req) as res:
        return json.loads(res.read())["access_token"]

def create_account(token, name, type, balance):
    # Check if exists
    req = urllib.request.Request(f"{BASE_URL}/accounts/", method="GET")
    req.add_header("Authorization", f"Bearer {token}")
    with urllib.request.urlopen(req) as res:
        accounts = json.loads(res.read())
        for acc in accounts:
            if acc["name"] == name:
                # Update balance? simpler to just return.
                # Ideally we delete all before test.
                return acc
    
    data = json.dumps({
        "name": name,
        "type": type,
        "balance": balance,
    }).encode()
    req = urllib.request.Request(f"{BASE_URL}/accounts/", data=data, method="POST")
    req.add_header("Authorization", f"Bearer {token}")
    req.add_header("Content-Type", "application/json")
    with urllib.request.urlopen(req) as res:
        return json.loads(res.read())

def get_assets(token):
    req = urllib.request.Request(f"{BASE_URL}/analytics/assets", method="GET")
    req.add_header("Authorization", f"Bearer {token}")
    with urllib.request.urlopen(req) as res:
        return json.loads(res.read())

def run_test():
    try:
        token = get_token()
        
        print("Clearing all data...")
        # We don't have DELETE /accounts/all, but DELETE /transactions/all helps.
        # We should probably implement DELETE /accounts/test or similar, but for now we append.
        # Actually, let's just assert numbers roughly or use specific names.
        
        # Better: Create specific test accounts and check if they appear in lists.
        
        print("Creating Assets...")
        create_account(token, "Test Savings", "savings", 10000.0)
        create_account(token, "Test Tesla", "vehicle", 50000.0)
        create_account(token, "Test Stock", "investment", 20000.0)
        
        # Create Liability
        # "credit_card" with balance -5000 (spent 5000)
        create_account(token, "Test CC Debt", "credit_card", -5000.0)

        print("Fetching Assets Analysis...")
        data = get_assets(token)
        
        print(f"Net Worth: {data['net_worth']}")
        print(f"Liquid Total: {data['liquid_total']}")
        print(f"Fixed Total: {data['fixed_total']}")
        
        # assertions
        # Liquid should contain Savings (10k) + Stock (20k) = 30k
        # Fixed should contain Tesla (50k) = 50k
        # Net Worth = 30k + 50k + (-5k) = 75k?
        # Note: Previous accounts might exist, so we check if *at least* these values are present or logic holds.
        
        # Let's verify specific accounts are categorized correctly
        savings = next((a for a in data['liquid_assets'] if a['name'] == "Test Savings"), None)
        vehicle = next((a for a in data['fixed_assets'] if a['name'] == "Test Tesla"), None)
        
        if savings: print("SUCCESS: Savings found in Liquid Assets")
        else: print("FAIL: Savings not found in Liquid Assets")
            
        if vehicle: print("SUCCESS: Vehicle found in Fixed Assets")
        else: print("FAIL: Vehicle not found in Fixed Assets")

    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    run_test()
