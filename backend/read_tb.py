with open("output.txt", "r", encoding="utf-16le") as f:
    lines = f.readlines()

for i, line in enumerate(lines):
    if "FAILURES" in line:
        for l in lines[i:i+100]:
            print(l, end="")
        break
