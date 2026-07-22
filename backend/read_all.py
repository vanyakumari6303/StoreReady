with open("test_results.txt", "r", encoding="utf-16le", errors="ignore") as f:
    content = f.read()

with open("test_results_converted.txt", "w", encoding="utf-8") as f:
    f.write(content)
