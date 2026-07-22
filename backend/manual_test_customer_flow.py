import requests
import json

TENANT_ID = '8303a754-6e17-4bc7-b0f8-261ee7d25dd5'
BASE = 'http://localhost:8000/api/v1/storefront'
headers = {'X-Tenant-ID': TENANT_ID, 'Content-Type': 'application/json'}

results = {}

# Step 1: Login (user already exists)
print('=== TEST 1: Customer Login ===')
r = requests.post(f'{BASE}/auth/login', headers=headers, json={
    'email': 'priya@teststore.com',
    'password': 'TestPass123!'
})
print(f'Status: {r.status_code}')
assert r.status_code == 200, f"Login FAILED: {r.text[:300]}"
token = r.json().get('access_token')
customer_id = r.json().get('customer_id')
print(f'PASS - Token obtained, Customer ID: {customer_id}')
results['login'] = 'PASS'

auth_headers = {**headers, 'Authorization': f'Bearer {token}'}

# Step 2: Get cart (empty)
print()
print('=== TEST 2: Get Customer Cart ===')
r = requests.get(f'{BASE}/cart', headers=auth_headers)
print(f'Status: {r.status_code}')
if r.status_code == 200:
    cart = r.json()
    print(f'PASS - Cart items: {cart.get("total_items")} Grand total: {cart.get("grand_total")}')
    results['get_cart'] = 'PASS'
else:
    print(f'FAIL: {r.text[:300]}')
    results['get_cart'] = 'FAIL'

# Step 3: Browse products
print()
print('=== TEST 3: Browse Products (pagination) ===')
r = requests.get(f'{BASE}/products?limit=3&sort_by=price_asc', headers=headers)
print(f'Status: {r.status_code}')
assert r.status_code == 200, f"Browse FAILED: {r.text[:200]}"
data = r.json()
total = data.get('total')
items = data.get('items', [])
print(f'PASS - Total products: {total}, Pages: {data.get("pages")}')
for p in items:
    print(f'  - {p["name"]} | INR {p["price"]}')
results['browse_products'] = 'PASS'
first_product_id = items[0]['id'] if items else None

# Step 4: Search products
print()
print('=== TEST 4: Search Products (search=keyboard) ===')
r = requests.get(f'{BASE}/products?search=keyboard', headers=headers)
print(f'Status: {r.status_code}')
if r.status_code == 200:
    s = r.json()
    print(f'PASS - Search results: {s.get("total")} products matching "keyboard"')
    for p in s.get('items', []):
        print(f'  - {p["name"]} | INR {p["price"]}')
    results['search'] = 'PASS'
else:
    print(f'FAIL: {r.text[:200]}')
    results['search'] = 'FAIL'

# Step 5: Add to cart
print()
print('=== TEST 5: Add Product to Cart ===')
if first_product_id:
    r = requests.post(f'{BASE}/cart/items', headers=auth_headers, json={
        'product_id': first_product_id,
        'quantity': 2
    })
    print(f'Status: {r.status_code}')
    if r.status_code == 200:
        cart = r.json()
        print(f'PASS - Cart: {cart.get("total_items")} items, total=INR {cart.get("grand_total")}')
        for item in cart.get('items', []):
            print(f'  - {item["product_name"]} x{item["quantity"]} = INR {item["line_total"]}')
        results['add_to_cart'] = 'PASS'
        cart_item_id = cart['items'][0]['id'] if cart.get('items') else None
    else:
        print(f'FAIL: {r.text[:300]}')
        results['add_to_cart'] = 'FAIL'
        cart_item_id = None
else:
    print('SKIP - No product ID available')
    results['add_to_cart'] = 'SKIP'
    cart_item_id = None

# Step 6: Wishlist
print()
print('=== TEST 6: Wishlist Operations ===')
if first_product_id:
    r = requests.post(f'{BASE}/wishlist', headers=auth_headers, params={'product_id': first_product_id})
    print(f'Add to Wishlist Status: {r.status_code}')
    if r.status_code == 200:
        print(f'PASS - {r.json().get("message")}')
        results['wishlist_add'] = 'PASS'
    else:
        print(f'FAIL: {r.text[:200]}')
        results['wishlist_add'] = 'FAIL'

    r2 = requests.get(f'{BASE}/wishlist', headers=auth_headers)
    print(f'Get Wishlist Status: {r2.status_code}')
    if r2.status_code == 200:
        wl = r2.json()
        print(f'PASS - Wishlist has {len(wl)} items')
        results['wishlist_get'] = 'PASS'
    else:
        print(f'FAIL: {r2.text[:200]}')
        results['wishlist_get'] = 'FAIL'

# Step 7: Address Book
print()
print('=== TEST 7: Add Shipping Address ===')
r = requests.post(f'{BASE}/customer/addresses', headers=auth_headers, json={
    'full_name': 'Priya Test',
    'phone': '9876543210',
    'line1': '123, Tech Park',
    'line2': 'Electronic City',
    'city': 'Bengaluru',
    'state': 'Karnataka',
    'country': 'India',
    'postal_code': '560100',
    'is_default': True
})
print(f'Status: {r.status_code}')
if r.status_code == 200:
    addr = r.json()
    print(f'PASS - Address ID: {addr.get("id")}, City: {addr.get("city")}')
    results['add_address'] = 'PASS'
else:
    print(f'FAIL: {r.text[:300]}')
    results['add_address'] = 'FAIL'

# Step 8: Get categories
print()
print('=== TEST 8: Get Store Categories ===')
r = requests.get(f'{BASE}/categories', headers=headers)
print(f'Status: {r.status_code}')
if r.status_code == 200:
    cats = r.json()
    print(f'PASS - Categories: {cats}')
    results['categories'] = 'PASS'
else:
    print(f'FAIL: {r.text[:200]}')
    results['categories'] = 'FAIL'

# Print summary
print()
print('='*50)
print('EXECUTION SUMMARY')
print('='*50)
for test, result in results.items():
    icon = '[PASS]' if result == 'PASS' else ('[SKIP]' if result == 'SKIP' else '[FAIL]')
    print(f'{icon} {test.upper()}: {result}')
passed = sum(1 for r in results.values() if r == 'PASS')
total_tests = len(results)
print(f'\nResult: {passed}/{total_tests} tests PASSED')
