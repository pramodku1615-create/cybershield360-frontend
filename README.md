# CyberShield360 — React frontend

A complete frontend foundation for the CyberShield360 Spring Boot project.
React, Vite 6, Material UI, React Router, Axios, Formik, Yup and React Toastify.
Includes responsive login/registration, JWT session handling, protected ADMIN,
USER and GUEST dashboards, account views, loading screens, and API errors.

## 1. First run (Windows + VS Code)

1. Keep your old project safe. Rename the existing D:\cybershield360-frontend
   folder to cybershield360-frontend-backup, or extract this ZIP to a different
   parent directory. Do not overwrite your only copy of any existing project.
2. Extract the ZIP. It contains a top-level cybershield360-frontend folder.
3. In VS Code, open **File > Open Folder**, and select the extracted project folder
   (the folder containing package.json).
4. Open Terminal > New Terminal. Verify the location using Get-Location.
5. Run these commands in PowerShell (not inside a JSX editor):

```powershell
node -v
npm -v
npm ci
Copy-Item .env.example .env
npm run dev
```

Open http://localhost:5173/login . Start your separate Spring Boot project on
http://localhost:8080 before attempting to sign in. The login page itself loads
without the backend. If port 5173 is occupied, stop the previous Vite server;
do not run two copies of the app. If necessary, choose a different port and
update the backend CORS origin accordingly:

```powershell
npm run dev -- --port 5174
```

The project was built using Node 24 and Vite 6.4.6. Node 24 LTS is the recommended
setup. The ZIP excludes node_modules and dist. package-lock.json is included
for reproducible installation. Do not paste React source code into PowerShell;
edit the files in VS Code and save them (Ctrl+S).

If Windows Smart App Control still blocks Rollup or esbuild native dependencies,
this ZIP cannot change that policy. Do not disable protections just to run the
app; consult the device administrator or use an approved development environment.
The Vite native-binding problem and the earlier empty-file problem are separate.

## 2. Commands

| Command | Purpose |
| --- | --- |
| npm ci | Install exact locked dependencies |
| npm run dev | Start local Vite development server |
| npm test | Run five native Node tests for session parsing and roles |
| npm run build | Create optimized production assets in dist/ |
| npm run preview | Preview production build (not a production hosting server) |

For production, configure your host to serve index.html for non-file routes,
such as /login and /user/dashboard, because BrowserRouter uses history routing.
Set the correct VITE_API_BASE_URL before building. Use HTTPS in production.

## 3. Folder structure

```
src/
  api/
    authApi.js
    axiosInstance.js
  assets/                     # Reserved for project assets
  components/common/
    Brand.jsx
    DashboardOverview.jsx
    LoadingScreen.jsx
    PasswordField.jsx
  context/AuthContext.jsx
  layouts/
    AuthLayout.jsx
    DashboardLayout.jsx
  pages/
    Account.jsx
    admin/AdminDashboard.jsx
    auth/Login.jsx
    auth/Register.jsx
    guest/GuestDashboard.jsx
    user/UserDashboard.jsx
  routes/
    AppRoutes.jsx
    ProtectedRoute.jsx
  theme/theme.js
  utils/session.js
  App.jsx
  App.css
  index.css
  main.jsx
tests/session.test.js
.env.example
index.html
package.json
package-lock.json
vite.config.js
```

## 4. API contract — assumptions, not confirmed backend code

The actual Spring Boot DTOs and login controller were not supplied. The
previously discussed registration controller used POST /api/auth/register
and ApiResponse<UserResponse>. Its field names and actual response format
must still be checked. The following is this frontend's default contract.

Base URL in .env:
```
VITE_API_BASE_URL=http://localhost:8080/api
```

| Method + path under base URL | Expected request | Expected response |
| --- | --- | --- |
| POST /auth/register | fullName, username, email, password | 2xx success, optionally ApiResponse<UserResponse> |
| POST /auth/login | username, password | 2xx with a signed JWT and supported role; optional user data |

Registration JSON example (illustrative data only):
```json
{
  "fullName": "Example Student",
  "username": "student01",
  "email": "student01@example.com",
  "password": "example-password"
}
```

Confirm password is frontend-only. Public registration does not submit role;
the server must assign a permitted default role (usually USER or GUEST).
Admin accounts must be created or assigned only by an authorized backend
administrator. Do not expose an admin selection during public registration.

Login JSON:
```json
{
  "username": "student01",
  "password": "example-password"
}
```

Example successful login envelope:
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "<signed JWT issued by Spring Boot>",
    "user": {
      "id": 101,
      "username": "student01",
      "fullName": "Example Student",
      "email": "student01@example.com",
      "role": "USER"
    }
  }
}
```

The API helper accepts a direct response object or a data-wrapped response.
Token fields supported: token, accessToken, jwt.
Roles supported: ADMIN, USER, GUEST; ROLE_ prefixes normalized.
Role can come from a role/roles/authorities JWT claim or user/response role.
JWT must have numeric exp (seconds since Unix epoch); expired or malformed
tokens are rejected. Conflicting supported token/response roles are rejected.
If your backend returns non-standard claims or token fields, adapt
src/utils/session.js. If your LoginRequest uses email rather than username,
update src/pages/auth/Login.jsx and src/api/authApi.js. If RegisterRequest has
other fields or stricter validation, adjust Register.jsx accordingly.
Never copy server credentials, signing secrets or database passwords into
the frontend or VITE_ environment variables.

## 5. Spring Boot integration checklist

- Confirm /api/auth/register and /api/auth/login exist and are permitted for
  anonymous callers.
- Allow CORS for your exact local frontend origin http://localhost:5173,
  including POST, OPTIONS, Content-Type and Authorization. Configure CORS
  consistently with Spring Security. No wildcard production policy is needed.
- Use the Bearer header on authenticated API requests:
  Authorization: Bearer <server-issued JWT>
- Validate signatures, expiration, permissions and roles **on the backend**
  for every protected request. Frontend route checks are UI controls, not a
  security boundary. Never trust role or identity sent by a browser.
- Return 401 for invalid/missing/expired authentication and 403 for insufficient
  authorization. The frontend clears the session on protected-request 401.
- Return useful validation errors, e.g. {"message":"Username already exists"}.
- Test real registration and login from the browser Network tab, then verify
  role-specific endpoints using your backend test suite.

## 6. Route map

| Route | Access |
| --- | --- |
| / | Redirects to login or current role workspace |
| /login | Public |
| /register | Public |
| /admin/dashboard | ADMIN |
| /admin/account | ADMIN |
| /user/dashboard | USER |
| /user/account | USER |
| /guest/dashboard | Authenticated GUEST |
| /guest/account | Authenticated GUEST |
| /unauthorized | Access denied |

Guest means a signed-in account with GUEST role, not anonymous access.
This matches the previous ProtectedRoute configuration. If a public guest
page is required, create a separate public route.

## 7. Security and current scope

This is a frontend foundation, not a complete cyber incident management backend.
Dashboards present genuine local session details and role-specific guidance;
they do not pretend to have live detection metrics, incident reports, user
counts, URL scanning or user-management APIs. Those need additional backend
controllers and authorization. Account views are read-only.

JWT is retained in sessionStorage for tab persistence; this is readable by
JavaScript and is vulnerable if XSS occurs. For a production deployment consider
server-supported HttpOnly Secure SameSite cookie sessions with suitable CSRF
protection. No refresh-token or server revocation endpoint was assumed. Logout
clears the browser session, but does not revoke the server-issued token.
JWT claim decoding here is not cryptographic verification. No built-in demo
credentials or dummy session are included.

## 8. Troubleshooting

- Blank page: check DevTools Console, then run npm run build. All required
  JSX and JS files in this ZIP contain actual source.
- Cannot reach Spring Boot: confirm localhost:8080, context path and CORS.
- Incorrect username/password: inspect the login response and DTO in backend.
- Invalid token/unsupported role: inspect the login response format; do not
  paste real JWTs in chat or online decoders.
- Access denied: check the actual server-assigned role.
- CSS/default Vite logos: this project has no imports of starter hero/logo
  assets. Open the extracted project rather than the old Vite folder.
- In VS Code, use File > Save All after editing.

## 9. Validation performed

- Dependency installation: successful.
- Production build: successful (Vite 6.4.6, minor bundle-size warning).
- Automated session/role tests: 5 passed, 0 failed.
- Dev server startup: successful.
- Browser end-to-end test: attempted, but the testing environment lacked a
  working Chromium binary. UI runtime and actual Spring Boot integration have
  not been verified. No real backend credentials or API responses were used.
