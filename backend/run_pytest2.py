import subprocess
import sys
import os

os.chdir(r"c:\Users\vanya\Desktop\SStoreRReady\backend")
result = subprocess.run(
    [r"c:\Users\vanya\Desktop\SStoreRReady\backend\.venv\Scripts\python.exe", "-m", "pytest",
     r"c:\Users\vanya\Desktop\SStoreRReady\backend\tests\test_jobs.py", "-v",
     "--rootdir", r"c:\Users\vanya\Desktop\SStoreRReady\backend",
     "--tb=short"],
    capture_output=True, text=True, timeout=120
)
with open(r"c:\Users\vanya\Desktop\SStoreRReady\backend\test_jobs_output.txt", "w", encoding="utf-8") as f:
    f.write("=== STDOUT ===\n")
    f.write(result.stdout)
    f.write("\n=== STDERR ===\n")
    f.write(result.stderr)
    f.write(f"\n=== EXIT CODE: {result.returncode} ===\n")
print(f"Done. Exit code: {result.returncode}")
