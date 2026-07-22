import subprocess
import sys
import os

python_exe = sys.executable
backend_dir = os.path.dirname(os.path.abspath(__file__))
output_file = os.path.join(backend_dir, 'test_system_results.txt')

print(f"Python: {python_exe}")
print(f"Backend dir: {backend_dir}")
print(f"Output file: {output_file}")

try:
    result = subprocess.run(
        [python_exe, '-m', 'pytest', 'tests/test_system.py', '-x', '-v', '--tb=short', '--no-header'],
        capture_output=True,
        text=True,
        cwd=backend_dir,
        timeout=300
    )
    
    with open(output_file, 'w', encoding='utf-8') as f:
        f.write("=== STDOUT ===\n")
        f.write(result.stdout if result.stdout else "(empty)")
        f.write("\n=== STDERR ===\n")
        f.write(result.stderr if result.stderr else "(empty)")
        f.write(f"\n=== RETURN CODE: {result.returncode} ===\n")

    print(f"Done. RC={result.returncode}")
    print(f"File exists: {os.path.exists(output_file)}")
    print(f"Stdout len: {len(result.stdout)}")
    print(f"Stderr len: {len(result.stderr)}")
    # Print last 3000 chars of stdout directly
    if result.stdout:
        print("--- Last 3000 chars of stdout ---")
        print(result.stdout[-3000:])
    if result.stderr:
        print("--- Last 1000 chars of stderr ---")
        print(result.stderr[-1000:])
except Exception as e:
    print(f"Error: {e}")
    import traceback
    traceback.print_exc()
