import subprocess
import os
import sys

print("Python version:", sys.version)
print("Current directory:", os.getcwd())

cmd = [
    r"c:\Users\vanya\Desktop\SStoreRReady\backend\.venv\Scripts\python.exe",
    "-m",
    "pytest",
    r"c:\Users\vanya\Desktop\SStoreRReady\backend\tests\test_jobs.py",
    "-v"
]
print("Running command:", " ".join(cmd))
try:
    result = subprocess.run(cmd, capture_output=True, text=True, timeout=60)
    print("Return code:", result.returncode)
    print("STDOUT:")
    print(result.stdout)
    print("STDERR:")
    print(result.stderr)
    
    with open("test_jobs_run_output.txt", "w", encoding="utf-8") as f:
        f.write(result.stdout)
        f.write("\n")
        f.write(result.stderr)
except Exception as e:
    print("Exception occurred:", e)
