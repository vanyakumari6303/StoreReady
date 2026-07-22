import subprocess
import sys
import os

backend_dir = r"c:\Users\vanya\Desktop\SStoreRReady\backend"
python_exe = r"c:\Users\vanya\Desktop\SStoreRReady\backend\.venv\Scripts\python.exe"

print("Starting test run...")
result = subprocess.run(
    [python_exe, "-m", "pytest", "tests", "-v", "--tb=short"],
    capture_output=True,
    text=True,
    cwd=backend_dir
)

output_file = os.path.join(backend_dir, "pytest_failure_output.txt")
with open(output_file, "w", encoding="utf-8") as f:
    f.write("=== STDOUT ===\n")
    f.write(result.stdout)
    f.write("\n=== STDERR ===\n")
    f.write(result.stderr)
    f.write(f"\n=== RETURN CODE: {result.returncode} ===\n")

print(f"Test run completed. Return code: {result.returncode}")
print("Failing tests summary:")
for line in result.stdout.splitlines():
    if " FAILED " in line or line.startswith("FAILED "):
        print(line)
