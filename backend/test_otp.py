import sys
sys.path.insert(0, ".")

import asyncio, urllib.request, json

if len(sys.argv) < 2:
    print("Usage: python test_otp.py <OTP_CODE>")
    sys.exit(1)

otp = sys.argv[1].strip()
phone = "+919632116303"

# Test via HTTP endpoint
print(f"Verifying OTP '{otp}' for {phone} via HTTP endpoint...")
req = urllib.request.Request(
    'http://localhost:8000/api/v1/auth/verify-otp',
    data=json.dumps({'phone': phone, 'otp': otp}).encode(),
    headers={'Content-Type': 'application/json', 'Origin': 'http://localhost:3000'}
)
try:
    res = urllib.request.urlopen(req)
    data = json.loads(res.read().decode())
    print(f"SUCCESS! Token: {data.get('access_token', '')[:40]}...")
    print(f"User: {data.get('user', {}).get('full_name')} - {data.get('user', {}).get('phone')}")
except urllib.error.HTTPError as e:
    body = json.loads(e.read().decode())
    print(f"FAILED - HTTP {e.code}: {body.get('detail', body)}")
