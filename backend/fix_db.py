import sqlite3

conn = sqlite3.connect('researchmentor.db')
conn.execute("UPDATE users SET is_admin=1, role='Admin' WHERE email='admin@researchmentor.ai'")
conn.execute("UPDATE users SET is_admin=0, role='Researcher' WHERE email='researcher@university.edu'")
conn.commit()
print("Fixed roles successfully.")
conn.close()
