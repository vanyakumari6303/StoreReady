with open("output.txt", "r", encoding="utf-16le") as f:
    content = f.read()
print(content[-2000:])
