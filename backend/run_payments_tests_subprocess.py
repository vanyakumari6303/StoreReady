import subprocess
import os
import sys

backend_dir = r"c:\Users\vanya\Desktop\SStoreRReady\backend"
python_exe = os.path.join(backend_dir, ".venv", "Scripts", "python.exe")
output_file = os.path.join(backend_dir, "payments_test_results.txt")

print(f"Starting payments tests subprocess runner using {python_exe}...")
sys.stdout.flush()

try:
    result = subprocess.run(
        [python_exe, "-m", "pytest", "tests/test_payments.py", "-v"],
        capture_output=True,
        text=True,
        cwd=backend_dir,
        timeout=180
    )
    
    with open(output_file, "w", encoding="utf-8") as f:
        f.write("=== STDOUT ===\n")
        f.write(result.stdout or "(empty)")
        f.write("\n=== STDERR ===\n")
        f.write(result.stderr or "(empty)")
        f.write(f"\n=== RETURN CODE: {result.returncode} ===\n")
        
    print(f"Process completed with return code: {result.returncode}")
    print(f"Results written to: {output_file}")
except subprocess.TimeoutExpired as e:
    print(f"Subprocess timed out: {e}")
    with open(output_file, "w", encoding="utf-8") as f:
        f.write(f"TIMEOUT EXPIRED: {e}\n")
        if e.stdout:
            f.write(f"STDOUT:\n{e.stdout.decode('utf-8', errors='replace')}\n")
        if e.stderr:
            f.write(f"STDERR:\n{e.stderr.decode('utf-8', errors='replace')}\n")
except Exception as e:
    print(f"Error executing payments tests: {e}")
    with open(output_file, "w", encoding="utf-8") as f:
        f.write(f"EXCEPTION: {e}\n")
