"""
Comprehensive test runner for StoreReady backend.
Runs full pytest suite and writes detailed results to a file.
"""
import subprocess
import sys
import os

backend_dir = os.path.dirname(os.path.abspath(__file__))
venv_python = os.path.join(backend_dir, ".venv", "Scripts", "python.exe")
output_file = os.path.join(backend_dir, "full_test_results.txt")

# Step 1: Run full pytest suite
try:
    result = subprocess.run(
        [venv_python, "-m", "pytest", "-v", "--tb=short", "--no-header",
         "-q", "--durations=10"],
        capture_output=True,
        text=True,
        cwd=backend_dir,
        timeout=300,
        env={**os.environ, "PYTHONDONTWRITEBYTECODE": "1"}
    )

    with open(output_file, "w", encoding="utf-8") as f:
        f.write("=== FULL TEST SUITE RESULTS ===\n\n")
        f.write("=== STDOUT ===\n")
        f.write(result.stdout or "(empty)")
        f.write("\n=== STDERR ===\n")
        f.write(result.stderr or "(empty)")
        f.write(f"\n=== EXIT CODE: {result.returncode} ===\n")

    # Print summary to stdout for task log capture
    print(f"EXIT_CODE={result.returncode}")
    # Print last portion of stdout
    if result.stdout:
        lines = result.stdout.strip().split('\n')
        # Print last 80 lines
        for line in lines[-80:]:
            print(line)
    if result.returncode != 0 and result.stderr:
        print("--- STDERR (last 40 lines) ---")
        err_lines = result.stderr.strip().split('\n')
        for line in err_lines[-40:]:
            print(line)
except Exception as e:
    with open(output_file, "w", encoding="utf-8") as f:
        f.write(f"EXCEPTION: {e}\n")
    print(f"EXCEPTION: {e}")
    import traceback
    traceback.print_exc()
