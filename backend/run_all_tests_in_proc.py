import sys
import os

backend_dir = r"c:\Users\vanya\Desktop\SStoreRReady\backend"
sys.path.insert(0, os.path.join(backend_dir, ".venv", "Lib", "site-packages"))
sys.path.insert(0, backend_dir)

import pytest

print("Starting in-process test runner...")
output_file = os.path.join(backend_dir, "full_test_results.txt")

try:
    # We redirect stdout and stderr to a file so we capture everything, but we also print to console
    # class DoubleWriter to write to both stdout and file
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

    print("Executing pytest suite...")
    # Run all tests in 'tests' directory
    exit_code = pytest.main([
        "-v",
        "tests"
    ])
    print(f"\nFinished. Exit code: {exit_code}")
except Exception as e:
    print(f"Error: {e}")
    import traceback
    traceback.print_exc()
