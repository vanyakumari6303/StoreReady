import json
import os

backend_dir = r"c:\Users\vanya\Desktop\SStoreRReady\backend"
json_path = os.path.join(backend_dir, "coverage.json")
output_path = os.path.join(backend_dir, "coverage_summary.txt")

with open(json_path, "r", encoding="utf-8") as f:
    data = json.load(f)

files = data["files"]
module_totals = {
    "Services": {"statements": 0, "covered": 0},
    "Routers": {"statements": 0, "covered": 0},
    "Models": {"statements": 0, "covered": 0},
    "Customer Portal": {"statements": 0, "covered": 0},
    "Payments": {"statements": 0, "covered": 0},
    "Dashboard": {"statements": 0, "covered": 0},
    "Other": {"statements": 0, "covered": 0}
}

for filepath, info in files.items():
    # Normalize paths
    path_parts = filepath.replace("\\", "/").split("/")
    
    # Check total statements and covered lines
    stmts = info["summary"]["num_statements"]
    covered = info["summary"]["covered_lines"]
    
    # Classify file
    classified = False
    
    if "app/services" in filepath.replace("\\", "/"):
        if "payment" in filepath.lower() or "razorpay" in filepath.lower():
            module_totals["Payments"]["statements"] += stmts
            module_totals["Payments"]["covered"] += covered
            classified = True
        elif "dashboard" in filepath.lower():
            module_totals["Dashboard"]["statements"] += stmts
            module_totals["Dashboard"]["covered"] += covered
            classified = True
        elif "customer_portal" in filepath.lower():
            module_totals["Customer Portal"]["statements"] += stmts
            module_totals["Customer Portal"]["covered"] += covered
            classified = True
        else:
            module_totals["Services"]["statements"] += stmts
            module_totals["Services"]["covered"] += covered
            classified = True
            
    elif "app/api/v1" in filepath.replace("\\", "/"):
        if "payment" in filepath.lower():
            module_totals["Payments"]["statements"] += stmts
            module_totals["Payments"]["covered"] += covered
            classified = True
        elif "dashboard" in filepath.lower():
            module_totals["Dashboard"]["statements"] += stmts
            module_totals["Dashboard"]["covered"] += covered
            classified = True
        elif "customer_portal" in filepath.lower():
            module_totals["Customer Portal"]["statements"] += stmts
            module_totals["Customer Portal"]["covered"] += covered
            classified = True
        else:
            module_totals["Routers"]["statements"] += stmts
            module_totals["Routers"]["covered"] += covered
            classified = True
            
    elif "app/models" in filepath.replace("\\", "/"):
        module_totals["Models"]["statements"] += stmts
        module_totals["Models"]["covered"] += covered
        classified = True
        
    if not classified:
        module_totals["Other"]["statements"] += stmts
        module_totals["Other"]["covered"] += covered

with open(output_path, "w", encoding="utf-8") as out:
    out.write("=== COVERAGE SUMMARY BY MODULE ===\n\n")
    for name, totals in module_totals.items():
        stmts = totals["statements"]
        cov = totals["covered"]
        pct = (cov / stmts * 100.0) if stmts > 0 else 100.0
        out.write(f"- {name}: {pct:.2f}% ({cov}/{stmts} statements)\n")

print("Generated coverage_summary.txt")
