import sys
import os
import pytest

backend_dir = r"c:\Users\vanya\Desktop\SStoreRReady\backend"
sys.path.insert(0, os.path.join(backend_dir, ".venv", "Lib", "site-packages"))
sys.path.insert(0, backend_dir)

output_file = os.path.join(backend_dir, "pytest_run_log.txt")

with open(output_file, "w", encoding="utf-8") as f:
    sys.stdout = f
    sys.stderr = f
    print("Starting targeted coverage tests...")
    exit_code = pytest.main(["-v", "tests/test_coverage_improvement.py"])
    print(f"Finished. Exit code: {exit_code}")
