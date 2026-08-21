import os
import sys

# Add the app directory to the sys.path
sys.path.append(os.path.join(os.path.dirname(__file__), "app"))

from app.database import engine, SessionLocal
from app import models
from app.auth import get_password_hash
from sqlalchemy import text

def run_migration():
    # Add phone_number column if it doesn't exist
    try:
        with engine.connect() as conn:
            conn.execute(text("ALTER TABLE users ADD COLUMN phone_number VARCHAR(20) NULL;"))
            conn.execute(text("CREATE UNIQUE INDEX ix_users_phone_number ON users(phone_number);"))
            conn.commit()
            print("Successfully added phone_number column and index.")
    except Exception as e:
        print(f"Column might already exist or error occurred: {e}")

    # Ensure admin user
    db = SessionLocal()
    try:
        # Update existing roles to 'user' if they are not 'admin'
        db.execute(text("UPDATE users SET role = 'user' WHERE role != 'admin' AND role != 'Admin'"))
        db.execute(text("UPDATE users SET role = 'admin' WHERE role = 'Admin'"))
        
        admin_email = "admin@researchmentor.ai"
        admin_user = db.query(models.User).filter(models.User.email == admin_email).first()
        if not admin_user:
            print("Creating admin user...")
            admin_user = models.User(
                name="System Admin",
                email=admin_email,
                password_hash=get_password_hash("admin123"),
                is_admin=True,
                role="admin"
            )
            db.add(admin_user)
            db.commit()
            db.refresh(admin_user)
            print("Admin user created successfully.")
        else:
            print("Admin user already exists. Updating role to admin...")
            admin_user.is_admin = True
            admin_user.role = "admin"
            db.commit()
            print("Admin user updated successfully.")
            
    except Exception as e:
        print(f"Error updating admin user: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    run_migration()
