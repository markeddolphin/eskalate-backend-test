# Testing the News API

With the server running (`npm run dev`), you can verify behavior as described in the assessment.

## Quick automated check (Node 18+)

From the `backend` folder:

```bash
node scripts/test-api.mjs
```

This runs through signup, login, article CRUD, public feed, read tracking, and author dashboard, and prints **PASS** / **FAIL** for each step.

---

## Manual testing

Base URL: `http://localhost:3000`. In **PowerShell** use the `Invoke-RestMethod` examples below (native `curl` in PowerShell is an alias and has different syntax). In **Git Bash** you can use the `curl` commands.

### 1. Signup (User Story 1)

**Strong password:** 8+ chars, uppercase, lowercase, number, special char. **Role** required. **Duplicate email → 409.**

**PowerShell:**
```powershell
# Author
Invoke-RestMethod -Uri "http://localhost:3000/auth/signup" -Method POST -ContentType "application/json" -Body '{"name":"Test Author","email":"author@test.com","password":"Strong1!pass","role":"author"}'

# Reader
Invoke-RestMethod -Uri "http://localhost:3000/auth/signup" -Method POST -ContentType "application/json" -Body '{"name":"Test Reader","email":"reader@test.com","password":"Strong1!pass","role":"reader"}'
```

**Git Bash (curl):**
```bash
curl -X POST http://localhost:3000/auth/signup -H "Content-Type: application/json" -d "{\"name\":\"Test Author\",\"email\":\"author@test.com\",\"password\":\"Strong1!pass\",\"role\":\"author\"}"
```

Expect `Success: true`, `Object` with user (no password). Run signup again with same email → **409** and `Errors` list.

Weak password → **400** and validation errors.

### 2. Login (User Story 2)

**PowerShell:**
```powershell
$login = Invoke-RestMethod -Uri "http://localhost:3000/auth/login" -Method POST -ContentType "application/json" -Body '{"email":"author@test.com","password":"Strong1!pass"}'
$login
$token = $login.Object.token
```

**Git Bash:** `curl -X POST http://localhost:3000/auth/login -H "Content-Type: application/json" -d "{\"email\":\"author@test.com\",\"password\":\"Strong1!pass\"}"`

Expect `Success: true`, `Object.token` = JWT. Save it as `$token` for next steps. Decode at [jwt.io](https://jwt.io) to check **sub** and **role**.

### 3. Author: create article (User Story 3)

**PowerShell:**
```powershell
$body = '{"title":"My First Article","content":"This is the article content that is at least fifty characters long for validation.","category":"Tech","status":"Published"}'
$headers = @{ Authorization = "Bearer $token" }
$create = Invoke-RestMethod -Uri "http://localhost:3000/articles" -Method POST -ContentType "application/json" -Headers $headers -Body $body
$create
$articleId = $create.Object.id
```

**Git Bash:** `curl -X POST http://localhost:3000/articles -H "Content-Type: application/json" -H "Authorization: Bearer $token" -d "{\"title\":\"My First Article\",\"content\":\"This is the article content that is at least fifty characters long for validation.\",\"category\":\"Tech\",\"status\":\"Published\"}"`

Expect **201**, `Object` with article and author. Save `Object.id` as `$articleId` for later.

Validation: short title (>150 chars) or short content (<50 chars) → **400**.

### 4. Author: list my articles – GET /articles/me (User Story 8)

**PowerShell:**
```powershell
Invoke-RestMethod -Uri "http://localhost:3000/articles/me?page=1&size=10" -Headers @{ Authorization = "Bearer $token" }
```

Expect **200**, paginated list with `PageNumber`, `PageSize`, `TotalSize`. Includes Draft and Published.

### 5. Public feed – GET /articles (User Story 4)

Only **Published** and **not deleted** articles. Filters: `category`, `author`, `q`. Pagination.

**PowerShell:**
```powershell
Invoke-RestMethod -Uri "http://localhost:3000/articles?page=1&size=10"
Invoke-RestMethod -Uri "http://localhost:3000/articles?category=Tech"
Invoke-RestMethod -Uri "http://localhost:3000/articles?author=Test&q=First"
```

Expect **200**, list only of published, non-deleted articles.

### 6. Read article (creates ReadLog) – GET /articles/:id (User Story 5)

**PowerShell:**
```powershell
Invoke-RestMethod -Uri "http://localhost:3000/articles/$articleId"
```

Expect **200**, full article. Each call creates a **ReadLog**. If the article is later soft-deleted, this returns **404** with message *"News article no longer available"* (use `try/catch` or `Invoke-WebRequest` to see status code).

### 7. Author: update article – PUT /articles/:id (User Story 3)

**PowerShell:**
```powershell
$headers = @{ Authorization = "Bearer $token" }
Invoke-RestMethod -Uri "http://localhost:3000/articles/$articleId" -Method PUT -ContentType "application/json" -Headers $headers -Body '{"title":"Updated Title","status":"Published"}'
```

Expect **200**, updated article. Using another author’s token → **403 Forbidden**.

### 8. Author dashboard – GET /author/dashboard (User Story 7)

**PowerShell:**
```powershell
Invoke-RestMethod -Uri "http://localhost:3000/author/dashboard?page=1&size=10" -Headers @{ Authorization = "Bearer $token" }
```

Expect **200**, paginated list of your articles with **TotalViews**.

### 9. Soft delete – DELETE /articles/:id (User Story 3)

**PowerShell:**
```powershell
Invoke-RestMethod -Uri "http://localhost:3000/articles/$articleId" -Method DELETE -Headers @{ Authorization = "Bearer $token" }
```

Expect **200**. Then get the same article again:

```powershell
try { Invoke-RestMethod -Uri "http://localhost:3000/articles/$articleId" } catch { $_.Exception.Response.StatusCode.value__ }
```

Expect **404**, or use `Invoke-WebRequest` and check `.StatusCode` for 404.

### 10. RBAC

- **POST /articles** or **GET /articles/me** with a **reader** token → **403** (Author only).
- **GET /author/dashboard** with reader token → **403**.

---

## Unit tests (mocked DB)

From `backend`:

```bash
npm test
```

Runs Jest tests in `backend/tests` (auth and articles with mocked Prisma).

---

## Summary checklist (assessment criteria)

| Criteria | How to verify |
|----------|----------------|
| Strong password, role, 409 on duplicate email | Signup with weak password / no role / same email twice |
| JWT with sub + role, 24h expiry | Login, decode token at jwt.io |
| Author CRUD, soft delete, 403 for other author | Create/update/delete as author; use other author token for 403 |
| GET /articles: published + not deleted, category/author/q, pagination | Public GET with filters; soft-delete then GET again |
| GET /articles/:id creates ReadLog, 404 if deleted | GET article; check ReadLog in DB; delete then GET |
| Author dashboard with TotalViews | GET /author/dashboard after reads (+ daily job for DailyAnalytics) |
| Response shape: Success, Message, Object, Errors (and pagination fields) | Inspect JSON in any response |
