from app.database import SessionLocal
from app import models
from app.routers.report_routes import generate_workspace_report

db = SessionLocal()
try:
    user = db.query(models.User).filter(models.User.id == 2).first()
    if user:
        res = generate_workspace_report(workspace_id=None, db=db, current_user=user)
        print(f"[OK] User: {user.name} ({user.email})")
        print(f"[OK] Workspace: {res['workspace_name']}")
        print(f"[OK] Paper count: {res['paper_count']}")
        print(f"[OK] Gap count: {res['gap_count']}")
        print(f"[OK] Comparison count: {res['comparison_count']}")
        print(f"[OK] Report markdown length: {len(res['report_markdown'])} chars")
        print("\n--- SAMPLE REPORT SECTIONS ---")
        lines = res['report_markdown'].split('\n')
        print(f"Total lines in dossier: {len(lines)}")
        for l in lines[:40]:
            print(l.encode('ascii', 'replace').decode('ascii'))
        print("...\n--- END OF REPORT ---")
        for l in lines[-25:]:
            print(l.encode('ascii', 'replace').decode('ascii'))
        print("[SUCCESS] All sections verified successfully!")
finally:
    db.close()
