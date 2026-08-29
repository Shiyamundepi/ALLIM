# ALLIM — Daily Reminder System

Full-stack BTech project: **HTML/CSS/JS frontend + Spring Boot REST API + MySQL**

Tagline: *"Your Day. Your Tasks. Your Time."*

---

## 1. Project Structure

```
ALLIM/
├── frontend/
│   ├── index.html        Login / Signup page
│   ├── dashboard.html    Main app after login
│   ├── style.css
│   └── script.js
│
└── backend/
    └── daily-reminder/
        ├── pom.xml
        └── src/main/
            ├── java/com/allim/reminder/
            │   ├── DailyReminderApplication.java
            │   ├── config/        (CorsConfig, PasswordConfig)
            │   ├── controller/    (AuthController, ReminderController)
            │   ├── model/         (User, Reminder — JPA entities)
            │   ├── repository/    (UserRepository, ReminderRepository)
            │   ├── service/       (UserService, ReminderService)
            │   ├── dto/           (request/response objects)
            │   └── exception/     (custom exceptions + global handler)
            └── resources/
                └── application.properties
```

## 2. Required Software

- JDK 17 or 21 (`java -version`)
- Maven (or use the included wrapper if you generate one via Spring Initializr — see step 4 below)
- MySQL Server 8.x + MySQL Workbench
- VS Code with: "Extension Pack for Java", "Spring Boot Extension Pack", "Live Server"

## 3. Database Setup

Open MySQL Workbench and run:

```sql
CREATE DATABASE IF NOT EXISTS allim_reminder;
```

That's the **only** manual database step. Spring Boot + Hibernate will automatically create the `users` and `reminders` tables (with the correct columns and a foreign key relationship) the first time you run the backend, because `spring.jpa.hibernate.ddl-auto=update` is set.

## 4. Configure the Backend

Open `backend/daily-reminder/src/main/resources/application.properties` and replace:

```properties
spring.datasource.password=YOUR_PASSWORD
```

with your actual MySQL root password.

> **Note on running in VS Code:** This project includes only `pom.xml` and source files (no Maven wrapper `mvnw`, since it can't be generated without internet access to Maven Central from this environment). In VS Code:
> 1. Open the `backend/daily-reminder` folder in VS Code.
> 2. Make sure you have Maven installed (`mvn -version`). If not, install it, or install the "Maven for Java" VS Code extension which can auto-detect/download Maven.
> 3. VS Code's Java extensions will detect `pom.xml` automatically and download the dependencies (spring-boot-starter-web, spring-data-jpa, mysql-connector-j, validation, spring-security-crypto) the first time you open the project — this requires internet access.

## 5. Run the Backend

In a terminal, inside `backend/daily-reminder`:

```bash
mvn spring-boot:run
```

You should see:
```
ALLIM Backend is running on http://localhost:8080
```

Hibernate will auto-create the tables — you'll see `create table users...` and `create table reminders...` in the console log (`spring.jpa.show-sql=true`).

**Verify:** open MySQL Workbench → `allim_reminder` schema → Tables → you should now see `users` and `reminders`.

## 6. Run the Frontend

The frontend is plain HTML/CSS/JS — no build step. Easiest option in VS Code:

1. Right-click `frontend/index.html` → **"Open with Live Server"** (installs a local server, usually at `http://127.0.0.1:5500`).
2. Or run `python -m http.server 5500` inside the `frontend` folder and open `http://localhost:5500/index.html`.

> Don't just double-click `index.html` to open it as a `file://` URL — some browsers restrict `fetch()` calls from `file://` origins. Serving it over `http://` (Live Server or `python -m http.server`) avoids this entirely.

## 7. Test the Full Flow

1. **Signup**: Go to the Sign Up tab, create an account. You should be redirected to the dashboard.
2. **Duplicate email**: Try signing up again with the same email — you should see "An account with this email already exists".
3. **Login**: Log out, then log back in with the same credentials.
4. **Invalid login**: Try a wrong password — you should see "Invalid email or password".
5. **Add Reminder**: Fill in the Add Reminder form and submit — it should appear instantly in the list below and the stats should update.
6. **Edit**: Click ✏️ on a reminder, change details, save.
7. **Complete**: Click the circular checkbox — the card should get a strikethrough title and move status to "Completed". Click again to mark it pending.
8. **Delete**: Click 🗑️, confirm in the dialog.
9. **Filter**: Use the dropdown (All / Pending / Completed) to filter the list.
10. **Notifications**: Add a reminder with today's date and a time 1–2 minutes from now. Allow browser notifications when prompted. Keep the dashboard tab open — within 20 seconds of the due time, you'll see an in-app toast and (if permission was granted) a native browser notification.
11. **Ownership check**: Sign up a second account in an incognito window — its dashboard should show zero reminders, confirming users can't see each other's data.

## 8. On Notifications & Background Limits

Browser notifications in this project only fire while the dashboard tab is **open** (it can be minimized or in the background, but the browser process must still be running). If the browser is fully closed, no notification can be delivered — that would require a separate always-on service (a backend scheduler + Web Push subscriptions), which is outside the scope of a locally-run student project. This is noted in the code (`script.js`) as well.

## 9. Authentication Design Note

This project uses **BCrypt password hashing** (via `spring-security-crypto`, not the full Spring Security framework) plus a **random session token** issued on login/signup. The frontend stores this token and sends it in the `Authorization` header on every request; the backend looks up the user by that token on the server before allowing any reminder operation. This is real, server-verified authentication — simpler to explain in a viva than a full JWT filter chain, while still preventing users from accessing each other's data. If your evaluator specifically wants JWT, the token field/flow can be swapped for a signed JWT with minimal changes to `UserService`.

## 10. Full Testing Checklist

- [ ] Signup works
- [ ] Duplicate email rejected
- [ ] Login works
- [ ] Invalid login rejected
- [ ] Dashboard loads
- [ ] User name displayed
- [ ] Add reminder works
- [ ] Reminder saved to MySQL
- [ ] Reminder appears on dashboard
- [ ] Edit works
- [ ] Delete works
- [ ] Complete works
- [ ] Pending filter works
- [ ] Completed filter works
- [ ] Statistics update
- [ ] Logout works
- [ ] User cannot access another user's reminders
- [ ] Notification works
- [ ] Responsive design works (resize browser / check on mobile width)

## 11. Common Errors & Fixes

| Error | Fix |
|---|---|
| `Communications link failure` on backend start | MySQL isn't running, or wrong host/port in `application.properties` |
| `Access denied for user 'root'@'localhost'` | Wrong password in `application.properties` |
| Frontend shows "Could not reach the server" | Backend isn't running on port 8080, or you're loading `index.html` via `file://` instead of a local server |
| CORS error in browser console | Make sure `CorsConfig.java` is present and the backend was restarted after any changes |
| `401 Unauthorized` on every reminder call | Token missing/expired — log out and log back in |
| Port 8080 already in use | Change `server.port` in `application.properties`, and update `API_BASE_URL` in `script.js` to match |
