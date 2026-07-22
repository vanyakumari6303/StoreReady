import sys
import os

backend_dir = r"c:\Users\vanya\Desktop\SStoreRReady\backend"
output_file = os.path.join(backend_dir, "failed_test_results.txt")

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

try:
    import pytest
    exit_code = pytest.main([
        "-v",
        "--lf",
        "tests"
    ])
    print(f"\nExit code: {exit_code}")
except Exception as e:
    import traceback
    traceback.print_exc()
