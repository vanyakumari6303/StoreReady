import sys
sys.path.insert(0, r"c:\Users\vanya\Desktop\SStoreRReady\backend\.venv\Lib\site-packages")
sys.path.insert(0, r"c:\Users\vanya\Desktop\SStoreRReady\backend")
import pytest

print("Initializing test runner...")
try:
    with open("system_test_output.txt", "w", encoding="utf-8") as f:
        sys.stdout = f
        sys.stderr = f
        
        print("Starting test execution...")
        exit_code = pytest.main([
            "-v",
            "tests/test_system.py"
        ])
        print(f"Finished. Exit code: {exit_code}")
    print("Test execution finished successfully.")
except Exception as e:
    print(f"Error running test runner: {e}")
