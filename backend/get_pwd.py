import os
import sys

with open("pwd_utf8.txt", "w", encoding="utf-8") as f:
    f.write(f"CWD: {os.getcwd()}\n")
    f.write(f"sys.executable: {sys.executable}\n")
    f.write(f"sys.argv: {sys.argv}\n")
