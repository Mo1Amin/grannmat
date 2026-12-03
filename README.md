# Grannmat

Hemlagad mat från grannar i Malmö. Webbplats med en liten backend.

- Live (static, demo mode in the browser): https://mo1amin.github.io/grannmat/
- Old app prototype: `/app/`

## Run with the backend

```
node server/server.js                 # http://localhost:5182
TRUST_PROXY=1 node server/server.js   # behind a tunnel or reverse proxy
```

No dependencies. Node 18 or newer.

- `core.js` holds the business rules (sign up, sign in, orders and stock, posting dishes, deleting an account). The server and the in-browser fallback both use it.
- `server/server.js` serves the site and a JSON API under `/api`. Passwords are hashed with scrypt, sessions are random tokens in an httpOnly SameSite cookie (only a hash is stored), POSTs must be JSON from the same origin, auth is rate limited, and `/server/` is never served as a file.
- Data is written to `server/data/db.json` (git ignored).
- On GitHub Pages there is no server, so `api.js` runs the same rules in the browser and stores them in localStorage. The footer shows which mode is active.

| Method | Path | |
|---|---|---|
| GET | /api/health | |
| GET | /api/catalog | sellers and dishes with stock |
| GET | /api/me | current user and orders |
| POST | /api/auth/signup, /api/auth/login, /api/auth/logout | |
| POST | /api/orders | `{ items: [{ id, qty }] }` |
| POST | /api/dishes | post a dish (signed in) |
| DELETE | /api/me | delete account and its data |
