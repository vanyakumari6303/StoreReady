import sys
import os

backend_dir = r"c:\Users\vanya\Desktop\SStoreRReady\backend"
site_packages = os.path.join(backend_dir, ".venv", "Lib", "site-packages")
if os.path.exists(site_packages):
    sys.path.insert(0, site_packages)
sys.path.insert(0, backend_dir)

import pytest

output_file = os.path.join(backend_dir, "payments_test_results.txt")

class SimpleFileWriter:
    def __init__(self, file_path):
        self.file = open(file_path, "w", encoding="utf-8")
    def write(self, data):
        self.file.write(data)
        self.file.flush()
    def flush(self):
        self.file.flush()

writer = SimpleFileWriter(output_file)
sys.stdout = writer
sys.stderr = writer

print("=== Starting Payment Tests Runner ===")
try:
    exit_code = pytest.main([
        "-v",
        os.path.join(backend_dir, "tests", "test_payments.py")
    ])
    print(f"Pytest finished. Exit code: {exit_code}")
except SystemExit as e:
    print(f"Pytest SystemExit raised. Code: {e.code}")
except Exception as ex:
    print(f"Error occurred: {ex}")
finally:
    print("=== Finished Payment Tests Runner ===")
    writer.file.close()
