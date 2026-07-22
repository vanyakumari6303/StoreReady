import pytest
import sys
import os

# Save original stdout/stderr
orig_stdout = sys.stdout
orig_stderr = sys.stderr

backend_dir = os.path.dirname(os.path.abspath(__file__))
output_file = os.path.join(backend_dir, "test_onboarding_results.txt")

try:
    with open(output_file, "w", encoding="utf-8") as f:
        sys.stdout = f
        sys.stderr = f
        
        # Run pytest
        exit_code = pytest.main([
            "--rootdir", backend_dir,
            os.path.join(backend_dir, "tests", "test_onboarding.py"),
            "-v"
        ])
        
        sys.stdout = orig_stdout
        sys.stderr = orig_stderr
        print(f"Pytest exited with code: {exit_code}")
except Exception as e:
    sys.stdout = orig_stdout
    sys.stderr = orig_stderr
    print(f"Error executing pytest: {e}")
