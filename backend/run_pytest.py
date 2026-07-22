import pytest
import sys

# Save original stdout/stderr
orig_stdout = sys.stdout
orig_stderr = sys.stderr

try:
    with open("test_execution_log.txt", "w", encoding="utf-8") as f:
        sys.stdout = f
        sys.stderr = f
        
        # Run pytest
        exit_code = pytest.main([
            "--rootdir", "c:/Users/vanya/Desktop/SStoreRReady/backend",
            "c:/Users/vanya/Desktop/SStoreRReady/backend/tests/test_jobs.py",
            "-v"
        ])
        sys.stdout = orig_stdout
        sys.stderr = orig_stderr
        print(f"Pytest exited with code: {exit_code}")
except Exception as e:
    sys.stdout = orig_stdout
    sys.stderr = orig_stderr
    print(f"Error executing pytest: {e}")
