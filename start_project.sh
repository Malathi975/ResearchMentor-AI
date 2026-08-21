#!/usr/bin/env bash
echo "==================================================="
echo "  Starting ResearchMentor AI (Full-Stack System)"
echo "==================================================="

# Start Backend
cd backend && python run.py &
BACKEND_PID=$!

# Start Frontend
cd ../frontend && npm run dev &
FRONTEND_PID=$!

echo "Backend PID: $BACKEND_PID"
echo "Frontend PID: $FRONTEND_PID"
echo "Application running at http://localhost:5173"

wait
