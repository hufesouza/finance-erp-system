import urllib.request
import urllib.parse
import json

BASE_URL = "http://localhost:8000"
LOGIN_DATA = urllib.parse.urlencode({"username": "hufesouza@gmail.com", "password": "Pedra173928*01"}).encode()

def get_token():
    req = urllib.request.Request(f"{BASE_URL}/auth/token", data=LOGIN_DATA, method="POST")
    with urllib.request.urlopen(req) as res:
        return json.loads(res.read())["access_token"]

def clear_all(token):
    req = urllib.request.Request(f"{BASE_URL}/transactions/all", method="DELETE")
    req.add_header("Authorization", f"Bearer {token}")
    with urllib.request.urlopen(req) as res:
        data = json.loads(res.read())
        print(f"Clear All Result: {data}")

try:
    token = get_token()
    print("Clearing all transactions...")
    clear_all(token)
except Exception as e:
    print(f"Error: {e}")
    try:
        if hasattr(e, 'read'):
            print(e.read().decode())
    except: pass
