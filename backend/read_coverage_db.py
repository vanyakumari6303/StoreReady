import sqlite3
import os

db_path = ".coverage"
out_path = "db_inspect.txt"

with open(out_path, "w", encoding="utf-8") as out:
    if not os.path.exists(db_path):
        out.write(".coverage database not found!\n")
        exit(1)

    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()

    try:
        cursor.execute("SELECT name FROM sqlite_master WHERE type='table'")
        tables = [row[0] for row in cursor.fetchall()]
        out.write(f"Tables: {tables}\n")
        
        # Let's inspect the tables
        for table in tables:
            cursor.execute(f"PRAGMA table_info({table})")
            out.write(f"Table info for {table}: {cursor.fetchall()}\n")
            
            cursor.execute(f"SELECT COUNT(*) FROM {table}")
            out.write(f"Count for {table}: {cursor.fetchone()[0]}\n")
    except Exception as e:
        out.write(f"Error: {e}\n")
    conn.close()

