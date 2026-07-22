import sys
import os

backend_dir = r"c:\Users\vanya\Desktop\SStoreRReady\backend"
output_file = os.path.join(backend_dir, "full_test_results.txt")

class DoubleWriter:
    def __init__(self, file_path):
        self.file = open(file_path, "w", encoding="utf-8")
        self.stdout = sys.__stdout__
    def write(self, data):
        self.file.write(data)
        self.stdout.write(data)
        self.file.flush()
        self.stdout.flush()
    def flush(self):
        self.file.flush()
        self.stdout.flush()

writer = DoubleWriter(output_file)
sys.stdout = writer
sys.stderr = writer

print("--- Robust In-Process Test Runner Started ---")
try:
    print("Setting up paths...")
    # Add virtualenv site-packages if needed, though virtualenv python should have them
    site_packages = os.path.join(backend_dir, ".venv", "Lib", "site-packages")
    if os.path.exists(site_packages):
        sys.path.insert(0, site_packages)
    sys.path.insert(0, backend_dir)
    
    print("Importing pytest...")
    import pytest
    
    print("Running pytest.main...")
    # Run all tests in tests directory
    exit_code = pytest.main([
        "-v",
        "tests"
    ])
    print(f"\npytest.main finished with exit code: {exit_code}")
except Exception as e:
    print(f"\nAn exception occurred during runner execution: {e}")
    import traceback
    traceback.print_exc()

print("--- Robust In-Process Test Runner Finished ---")
