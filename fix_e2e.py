with open('e2e_test.py', 'r', encoding='utf-8') as f:
    content = f.read()

content = content.replace('f"{BASE_URL}/', '"')
content = content.replace('f"{BASE_URL}"', '"')

with open('e2e_test.py', 'w', encoding='utf-8') as f:
    f.write(content)
print('Done')