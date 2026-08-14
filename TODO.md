# Debug & Fix: Database, Backend, Task Add/Delete

## Steps
- [x] 1. Fix `test-db.cjs` — Initialize schema before querying to verify database state
- [x] 2. Run the test — Verify database is working and check current data
- [x] 3. Fix the dashboard (`/`) — Update to use API for loading/adding tasks instead of localStorage only
- [x] 4. Fix `open-app.bat` — Use correct SSR startup command
- [x] 5. Test API endpoints — Verify tasks are properly added and deleted through the backend
- [x] 6. Clean up legacy `src/lib/server/` files — Remove dead code
