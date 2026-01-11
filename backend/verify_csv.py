import requests
import os

BASE_URL = "http://localhost:8000"
LOGIN_Email = "hufesouza@gmail.com"
LOGIN_PASS = "Pedra173928*01"
CSV_PATH = r"c:\Users\hufes\Desktop\FHX Engineering\projects\finance-erp\statement.csv"

def verify():
    # 1. Login
    print("Logging in...")
    resp = requests.post(f"{BASE_URL}/token", data={"username": LOGIN_Email, "password": LOGIN_PASS})
    if resp.status_code != 200:
        print(f"Login failed: {resp.text}")
        return
    token = resp.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # 2. Create Account for Testing
    print("Creating Test Account...")
    acc_data = {"name": "API Test Bank", "type": "Bank", "balance": 0.0}
    resp = requests.post(f"{BASE_URL}/accounts/", json=acc_data, headers=headers)
    if resp.status_code == 200:
        account = resp.json()
        acc_id = account["id"]
        print(f"Account created: ID {acc_id}")
    else:
        # Maybe it exists, let's find it
        msg = resp.json().get("detail", "")
        if "already registered" in str(msg) or True: # assume success or fetch
             # Fetch all
             accounts = requests.get(f"{BASE_URL}/accounts/", headers=headers).json()
             account = next((a for a in accounts if a["name"] == "API Test Bank"), None)
             if not account:
                 print("Could not create or find account.")
                 return
             acc_id = account["id"]
             print(f"Using existing account: ID {acc_id}")

    # 3. Upload CSV
    print(f"Uploading CSV to Account {acc_id}...")
    if not os.path.exists(CSV_PATH):
        print(f"File not found: {CSV_PATH}")
        return

    with open(CSV_PATH, 'rb') as f:
        files = {'file': ('statement.csv', f, 'text/csv')}
        data = {'account_id': acc_id}
        resp = requests.post(f"{BASE_URL}/transactions/upload", headers=headers, files=files, data=data)
        
    if resp.status_code == 200:
        print(f"Upload Success: {resp.json()}")
    else:
        print(f"Upload Failed: {resp.text}")
        return

    # 4. Verify Balance Update
    print("Verifying Balance...")
    resp = requests.get(f"{BASE_URL}/accounts/", headers=headers)
    accounts = resp.json()
    account = next((a for a in accounts if a["id"] == acc_id), None)
    
    print(f"Account Balance: {account['balance']}")
    
    if account['balance'] != 0.0:
        print("PASS: Balance updated (not zero).")
    else:
        print("FAIL: Balance is still 0.0.")

if __name__ == "__main__":
    verify()
