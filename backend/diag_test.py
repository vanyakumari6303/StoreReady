import sys
import os

output_file = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'diag.txt')
with open(output_file, 'w') as f:
    f.write("VERIFICATION_SUCCESS_DIAGNOSTICS_WORKING\n")
print("Wrote diagnostics")
