@echo off
echo ===================================================
echo   Starting ResearchMentor AI (Full-Stack System)
echo ===================================================
echo.

echo Starting FastAPI Backend Server on http://127.0.0.1:8080 ...
start "ResearchMentor AI - Backend" cmd /k "cd backend && python run.py"

echo.
echo Starting React Vite Frontend on http://localhost:5173 ...
start "ResearchMentor AI - Frontend" cmd /k "cd frontend && npm run dev"

echo.
echo System started successfully!
echo - Frontend: http://localhost:5173
echo - Backend API & Docs: http://127.0.0.1:8080/docs
echo.
echo Default Logins:
echo   - Admin: malathimalu@admin.com / saranvijay8590
echo   - Researcher: researcher@university.edu / researcher123
echo.
pause
