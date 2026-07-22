import os
path = r"c:\Users\vanya\Desktop\SStoreRReady\backend\test_file.txt"
with open(path, "w", encoding="utf-8") as f:
    f.write("hello from write_test_abs v4\n")
print(f"Successfully wrote to {path}")
