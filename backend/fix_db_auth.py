import sqlite3
import os

db_path = os.path.join(os.path.dirname(__file__), "researchmentor.db")

def fix_db():
    print(f"Connecting to {db_path}...")
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    
    columns = [
        ("login_method", "VARCHAR(50) DEFAULT 'email'"),
        ("reset_token", "VARCHAR(255)"),
        ("reset_token_expires", "DATETIME")
    ]
    
    for col_name, col_type in columns:
        try:
            cursor.execute(f"ALTER TABLE users ADD COLUMN {col_name} {col_type};")
            print(f"Successfully added column {col_name}.")
        except sqlite3.OperationalError as e:
            if "duplicate column name" in str(e).lower():
                print(f"Column {col_name} already exists. Skipping.")
            else:
                print(f"Error adding {col_name}: {e}")
                
    conn.commit()
    conn.close()
    print("Database fix completed.")

if __name__ == "__main__":
    fix_db()
