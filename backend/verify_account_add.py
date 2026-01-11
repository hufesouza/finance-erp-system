import urllib.request
import urllib.parse
import json

BASE_URL = "http://localhost:8000"
LOGIN_DATA = urllib.parse.urlencode({"username": "hufesouza@gmail.com", "password": "Pedra173928*01"}).encode()

def get_token():
    req = urllib.request.Request(f"{BASE_URL}/auth/token", data=LOGIN_DATA, method="POST")
    with urllib.request.urlopen(req) as res:
        return json.loads(res.read())["access_token"]

def create_account(token):
    # Create a random account
    import random
    acc_name = f"Test Bank {random.randint(1000,9999)}"
    data = json.dumps({
        "name": acc_name,
        "type": "Bank",
        "balance": 1000.0,
        "credit_limit": 0.0
    }).encode()
    
    req = urllib.request.Request(f"{BASE_URL}/accounts/", data=data, method="POST")
    req.add_header("Authorization", f"Bearer {token}")
    req.add_header("Content-Type", "application/json")
    
    try:
        with urllib.request.urlopen(req) as res:
            print(f"SUCCESS: Account '{acc_name}' created.")
            return json.loads(res.read())
    except Exception as e:
        print(f"FAIL: {e}")
        if hasattr(e, 'read'):
            print(e.read().decode())

try:
    token = get_token()
    create_account(token)
except Exception as e:
    print(f"Error: {e}")
