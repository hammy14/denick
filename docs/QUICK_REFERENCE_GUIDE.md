# Denick Admin Portal — Quick Reference Guide

A plain-language guide to the admin portal: the bar across the top, the
site switcher, and every left-hand navigation section — plus which sections
appear for which site.

---

## 1. The top bar (same on every screen)

Left to right:

| Control | What it does |
|---|---|
| ◀ / ▶ | Collapse / expand the left sidebar (desktop). |
| ☰ / ✕ | Open / close the sidebar drawer (mobile). |
| Denick logo | The admin portal's own brand. It stays "Denick" no matter which site you're managing (this is the control panel, not the site itself). |
| ⌘K Search | Opens the command palette to jump to any page or action. (Keyboard: Cmd/Ctrl + K.) |
| 🌙 / ☀️ | Toggle light / dark mode. |
| Your name + badge | Shows who's signed in and your role (`admin` = full access, `viewer` = read-only). |
| Sign Out | Logs you out. |

> Note: the page title in the main area shows the **active site's logo and name** (e.g. the CardSparky card logo), so you always know which site you're working on.

---

## 2. The site switcher (top of the left sidebar)

The **SITE** dropdown at the top of the sidebar picks which site you're
managing. Everything below it — and all the data on every page — is scoped to
that site. Switching sites reloads the dashboard and changes which sections
appear (see the table in section 4).

---

## 3. Left-hand navigation — what each section & tab means

### 🏠 OVERVIEW
- **Dashboard** — The home screen for the selected site: headline numbers
  (active projects, open vs. done tasks, posts published, social accounts,
  system health), quick-action buttons, recent activity, and the view tabs
  described in section 5.

### 📋 PROJECTS
- **Project Tracker** — Create and manage projects, tasks, works, and
  releases. Tasks move through a workflow (Idea → Backlog → In Progress →
  In Review → Done) and carry a priority, type (Enhancement/Bug/Change
  Request), and a "shirt size" estimate.

### 📢 CONTENT
- **Announcements** — Site-wide announcements / banners.
- **Tips** — Short tip content for the site.
- **Affiliates** — Affiliate links and partners.

### 📱 SOCIAL MEDIA
- **Accounts** — Connected social media accounts.
- **Posts** — Create and schedule social posts.
- **Calendar** — Calendar view of scheduled/published posts.
- **Analytics** — Social performance (reach, engagement, etc.).
- **Reddit** — Reddit-specific posting and tracking.

### ⚽ SOCCER BEACON *(SoccerBeacon only)*
- **Leagues / Teams / Players / Matches** — Manage the soccer data records.
- **Articles** — Editorial content for the site.
- **API Sync** — Pull/refresh data from the external sports API.

### 🎯 SEO
- **Research** — Target keywords, competitors, and content gaps.
- **Audit** — Technical SEO audit checklist.

### 📈 ANALYTICS
- **Content Analytics** — How the site's content is performing.

### 🖥️ MONITORING
- **System Metrics** *(new)* — Live backend health: request volume, error
  rate (5xx vs 4xx), the slowest / most error-prone API endpoints, and recent
  alerts.
- **Rank Tracking** — Keyword search-ranking positions over time.
- **Search Console** — Google Search Console data.
- **User Behavior** — On-site behavior analytics / heatmaps.

### 🛠️ TERMINAL OPERATIONS
Infrastructure and server operations for the site's backend:
- **Health Dashboard** — Overall server/service health.
- **Terminal Control** — Start/stop/restart controls.
- **Alerts & Notifications** — Operational alerts.
- **System Logs** — Application/server logs.
- **Performance Metrics** — CPU/memory/response-time trends.
- **Backup Status** — Backup history and status.
- **Configuration** — Service configuration.
- **Runbooks** — Step-by-step operational procedures.
- **Database Monitor** — Database health and activity.

### ⚙️ SITE MANAGEMENT
- **Logo** — The site's logo/branding settings.
- **Users** — User accounts for the selected site.
- **Databases** — Browse the site's database tables.
- **Login History** — Audit log of sign-ins.
- **Permissions** — Roles and access control.
- **Sites** — Add/edit the sites this portal manages.
- **Plan Requests** — Pending subscription/plan-upgrade requests.
- **Environment** — Environment variables and runtime info.
- **Data Migration** — Data import/migration tools.

---

## 4. Which sections appear for which site

The sidebar adapts to the selected site, so you won't see every section on
every site:

| Section | CardSparky | CaseCipher | Denick | SoccerBeacon | CardVaultIndex | Dark History America |
|---|:--:|:--:|:--:|:--:|:--:|:--:|
| Overview | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Projects | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Content | ✅ | ✅ | ✅ | ✅ | — | — |
| Social Media | ✅ | ✅ | ✅ | ✅ | — | — |
| Soccer Beacon | — | — | — | ✅ | — | — |
| SEO | ✅ | ✅ | ✅ | ✅ | — | — |
| Analytics | ✅ | ✅ | ✅ | ✅ | — | — |
| Monitoring | ✅ | ✅ | ✅ | ✅ | ✅ | — |
| Terminal Operations | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Site Management | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |

> Heads-up: **CardVaultIndex** and **Dark History America** currently show a
> reduced menu (no Content/Social/SEO/Analytics; Dark History also has no
> Monitoring). If those sites should have those sections, it's a one-line
> change in the navigation config — let me know.

Each section header is also **collapsible** (click it to fold/unfold); your
collapsed/expanded preferences are remembered.

---

## 5. In-page tabs at the top of the Dashboard

The Dashboard's main area has its own row of tabs:

| Tab | Shows |
|---|---|
| 📊 Overview | KPI cards, top projects, recent activity. |
| 🎯 Kanban | Tasks as a drag-friendly board by status. |
| 📋 Tasks | Task assignment view across the project. |
| ⚠️ Alerts | Overdue-task alerts. |
| 🚫 Blocking Tasks | Tasks that are blocking others. |
| 🎯 Critical Path | The critical path through the project schedule. |

Other pages (e.g. Project Tracker, SEO Research, Content) have their own
in-page tabs/sub-views for their specific data; they follow the same idea —
the tabs switch what's shown in the main panel without leaving the page.

---

*Generated as a reference for the Denick admin portal. If you'd like this
expanded with a screenshot-by-screenshot walkthrough or the exact sub-tabs on
every page, say the word.*
