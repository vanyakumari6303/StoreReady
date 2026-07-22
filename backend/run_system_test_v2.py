import subprocess
import sys
import os

backend_dir = os.path.dirname(os.path.abspath(__file__))
venv_python = os.path.join(backend_dir, ".venv", "Scripts", "python.exe")
output_file = os.path.join(backend_dir, "system_test_v2_output.txt")

try:
    result = subprocess.run(
        [venv_python, "-m", "pytest", "tests/test_system.py", "-v", "--tb=short", "--no-header"],
        capture_output=True,
        text=True,
        cwd=backend_dir,
        timeout=120,
        env={**os.environ, "PYTHONDONTWRITEBYTECODE": "1"}
    )
    
    with open(output_file, "w", encoding="utf-8") as f:
        f.write("=== STDOUT ===\n")
        f.write(result.stdout or "(empty)")
        f.write("\n=== STDERR ===\n")
        f.write(result.stderr or "(empty)")
        f.write(f"\n=== RETURN CODE: {result.returncode} ===\n")
    
    # Also print to stdout for direct capture
    print(f"RC={result.returncode}")
    print(result.stdout[-2000:] if result.stdout else "(no stdout)")
    if result.returncode != 0 and result.stderr:
        print("STDERR:", result.stderr[-1000:])
except Exception as e:
    print(f"EXCEPTION: {e}")
    import traceback
    traceback.print_exc()
