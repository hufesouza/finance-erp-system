import urllib.request
import urllib.parse
import json
import os
import mimetypes

BASE_URL = "http://localhost:8000"
LOGIN_DATA = urllib.parse.urlencode({"username": "hufesouza@gmail.com", "password": "Pedra173928*01"}).encode()
CSV_PATH = r"c:\Users\hufes\Desktop\FHX Engineering\projects\finance-erp\statement.csv"

def get_token():
    req = urllib.request.Request(f"{BASE_URL}/auth/token", data=LOGIN_DATA, method="POST")
    with urllib.request.urlopen(req) as res:
        return json.loads(res.read())["access_token"]

def create_account(token):
    data = json.dumps({"name": "API Test", "type": "Bank", "balance": 0.0}).encode()
    req = urllib.request.Request(f"{BASE_URL}/accounts/", data=data, method="POST")
    req.add_header("Authorization", f"Bearer {token}")
    req.add_header("Content-Type", "application/json")
    try:
        with urllib.request.urlopen(req) as res:
            return json.loads(res.read())["id"]
    except urllib.error.HTTPError as e:
        # If exists, find it
        req = urllib.request.Request(f"{BASE_URL}/accounts/", method="GET")
        req.add_header("Authorization", f"Bearer {token}")
        with urllib.request.urlopen(req) as res:
            accounts = json.loads(res.read())
            for acc in accounts:
                if acc["name"] == "API Test":
                    return acc["id"]
    return None

def upload_csv(token, acc_id):
    boundary = '----WebKitFormBoundary7MA4YWxkTrZu0gW'
    data = []
    
    # File field
    data.append(f'--{boundary}')
    data.append(f'Content-Disposition: form-data; name="file"; filename="statement.csv"')
    data.append('Content-Type: text/csv')
    data.append('')
    with open(CSV_PATH, 'rb') as f:
        data.append(f.read().decode('utf-8'))
    
    # Account ID field
    data.append(f'--{boundary}')
    data.append('Content-Disposition: form-data; name="account_id"')
    data.append('')
    data.append(str(acc_id))
    
    data.append(f'--{boundary}--')
    data.append('')
    
    payload = "\r\n".join(data).encode('utf-8')
    
    req = urllib.request.Request(f"{BASE_URL}/transactions/upload", data=payload, method="POST")
    req.add_header("Authorization", f"Bearer {token}")
    req.add_header("Content-Type", f"multipart/form-data; boundary={boundary}")
    
    with urllib.request.urlopen(req) as res:
        print(json.loads(res.read()))

def check_balance(token, acc_id):
    req = urllib.request.Request(f"{BASE_URL}/accounts/", method="GET")
    req.add_header("Authorization", f"Bearer {token}")
    with urllib.request.urlopen(req) as res:
        accounts = json.loads(res.read())
        for acc in accounts:
            if acc["id"] == acc_id:
                print(f"Final Balance: {acc['balance']}")
                if acc['balance'] != 0:
                    print("SUCCESS: Balance updated.")
                else:
                    print("FAIL: Balance is 0.")

try:
    print("Getting token...")
    token = get_token()
    print("Creating account...")
    acc_id = create_account(token)
    print(f"Account ID: {acc_id}")
    print("Uploading CSV...")
    upload_csv(token, acc_id)
    print("Checking balance...")
    check_balance(token, acc_id)
except urllib.error.HTTPError as e:
    print(f"Error: {e}")
    try:
        print(f"Details: {e.read().decode('utf-8')}")
    except:
        pass
except Exception as e:
    print(f"Error: {e}")
