# Quick Start: Create Projects with Kiro

## 🚀 The Better Way

Instead of running scripts, use **Kiro Specs** to create projects interactively in your IDE.

---

## 📋 Three Simple Steps

### Step 1: Provide Your Project Details

Just give me:
- **Project name**
- **Project description**
- **List of tasks** (as bullet points or detailed)
- **Any phases** you want to organize by

**Example:**
```
Project: "CardVaultIndex Educational Hub"
Site: CardVaultIndex (site_id: 5)

Phase 1: Foundation
- Create Beginner Start Page
- Create Card Identification Guide
- Create Condition Standards Page

Phase 2: Marketplace Education
- Create Comprehensive Marketplace Guide
- Create Selling Checklist
```

### Step 2: I Create a Spec

I'll create a structured spec file with:
- ✅ All your tasks with full details
- ✅ Estimated hours (human and AI)
- ✅ Implementation plans
- ✅ Priorities and sizes
- ✅ Phase organization

### Step 3: Execute and Verify

I'll:
- ✅ Create the project in the database
- ✅ Create all tasks with correct fields
- ✅ Verify everything in Project Tracker UI
- ✅ Show you the results

---

## 📝 What I Need From You

For each task, provide (or I can estimate):

| Field | Example | Notes |
|-------|---------|-------|
| **Title** | "Create User Dashboard" | Clear, descriptive |
| **Description** | "Build responsive dashboard..." | What needs to be done |
| **Priority** | High | Critical, High, Medium, Low |
| **Size** | L | XS, S, M, L, XL |
| **Est Hours** | 16 | Time for human to complete |
| **Actual Hours** | 8 | Time for AI model to complete |
| **Plan** | "1. Design layout 2. Build components..." | Step-by-step approach |
| **Phase** | 1 | Which phase this belongs to |

---

## 🎯 Example: From Bullet Points to Project

### Your Input:
```
Project: "My Trading Platform"
Site: CardVaultIndex

Tasks:
- Build marketplace interface
- Add payment processing
- Create seller dashboard
- Write documentation
```

### What I Create:

**Spec file** with:
```yaml
project:
  name: "My Trading Platform"
  description: "Complete trading platform for Pokémon cards"
  site_id: 5

tasks:
  - title: "Build Marketplace Interface"
    description: "Create responsive marketplace UI with product listings, search, filters, and shopping cart"
    type: "Enhancement"
    priority: "Critical"
    shirt_size: "L"
    assignee: "Eric"
    est_hours: 24
    actual_hours: 12
    plan: |
      1. Design marketplace layout
      2. Create product listing component
      3. Build search and filter UI
      4. Implement shopping cart
      5. Add responsive styling
      6. Test on mobile/desktop
    model: "Claude Haiku 4.5"
    phase: 1

  - title: "Add Payment Processing"
    description: "Integrate Stripe for secure payment processing with order management"
    type: "Enhancement"
    priority: "Critical"
    shirt_size: "L"
    assignee: "Eric"
    est_hours: 20
    actual_hours: 10
    plan: |
      1. Set up Stripe account
      2. Create payment endpoint
      3. Implement checkout flow
      4. Add order confirmation
      5. Test payment processing
    model: "Claude Haiku 4.5"
    phase: 1

  # ... more tasks
```

**Then I execute** to create:
- ✅ Project in database
- ✅ All tasks with full details
- ✅ Proper phase assignments
- ✅ Correct priorities and sizes

---

## 🔄 Workflow in Kiro

### Option A: Quick Creation (Recommended)

1. **You**: Share project details in chat
2. **Me**: Create spec file
3. **Me**: Execute creation
4. **You**: Verify in Project Tracker UI

### Option B: Iterative Refinement

1. **You**: Share project details
2. **Me**: Create spec file
3. **You**: Review and suggest changes
4. **Me**: Update spec
5. **Me**: Execute when ready
6. **You**: Verify results

### Option C: Use Template

1. **You**: Copy `denick/.kiro/specs/create-project.md`
2. **You**: Fill in your project details
3. **You**: Share with me
4. **Me**: Execute creation
5. **You**: Verify in UI

---

## 📚 Available Templates

### 1. Project Creation Template
**File**: `denick/.kiro/PROJECT_CREATION_TEMPLATE.md`

Complete template with all fields and examples. Use this as reference for what fields are available.

### 2. Spec Template
**File**: `denick/.kiro/specs/create-project.md`

Interactive spec template. Copy this and fill in your project details.

### 3. Project Creation Guide
**File**: `denick/PROJECT_CREATION_SCRIPTS_GUIDE.md`

Reference guide for all available creation methods (for reference only).

---

## 💡 Tips for Success

### 1. Be Specific
✅ Good: "Create user authentication with JWT tokens, login/logout endpoints, and session management"
❌ Bad: "Add auth"

### 2. Break Into Phases
✅ Good: Phase 1 (Foundation), Phase 2 (Enhancement), Phase 3 (Polish)
❌ Bad: All tasks in one phase

### 3. Realistic Estimates
✅ Good: 16 hours for complex feature
❌ Bad: 2 hours for complex feature

### 4. Clear Plans
✅ Good: "1. Design layout 2. Create components 3. Integrate API 4. Test"
❌ Bad: "Build it"

### 5. Consistent Assignee
✅ Good: All tasks assigned to "Eric"
❌ Bad: Mix of different assignees

---

## 🎯 Common Scenarios

### Scenario 1: New Feature Project
```
Project: "Add Real-Time Notifications"
Site: CardVaultIndex

Phase 1: Backend
- Set up WebSocket server
- Create notification database schema
- Build notification API endpoints

Phase 2: Frontend
- Create notification UI component
- Implement real-time updates
- Add notification preferences

Phase 3: Testing
- Write unit tests
- Integration testing
- User acceptance testing
```

### Scenario 2: Bug Fix Project
```
Project: "Critical Bug Fixes - Q2 2026"
Site: Denick

Phase 1: High Priority
- Fix authentication token expiration
- Fix dashboard loading performance
- Fix mobile responsive layout

Phase 2: Medium Priority
- Fix form validation errors
- Fix API error handling
- Fix database connection pooling
```

### Scenario 3: Refactoring Project
```
Project: "Code Refactoring - React Components"
Site: CaseCipher

Phase 1: Component Extraction
- Extract Header component
- Extract Footer component
- Extract Navigation component

Phase 2: State Management
- Implement Redux store
- Migrate component state
- Add Redux middleware

Phase 3: Testing
- Add unit tests
- Add integration tests
- Performance testing
```

---

## ✅ Verification Checklist

After project creation, verify:

- [ ] Project appears in Project Tracker UI
- [ ] All tasks visible under project
- [ ] Task count matches expected
- [ ] All priorities set correctly
- [ ] All sizes set correctly
- [ ] All assignees correct (Eric)
- [ ] All descriptions complete
- [ ] All plans detailed
- [ ] Phase assignments correct
- [ ] Est/Actual hours populated

---

## 🚀 Ready to Create?

**Just share your project details and I'll:**

1. ✅ Create a structured spec
2. ✅ Show you the plan
3. ✅ Execute the creation
4. ✅ Verify in Project Tracker

**What project would you like to create?**

---

## 📞 Need Help?

### Questions about fields?
→ See `denick/.kiro/PROJECT_CREATION_TEMPLATE.md`

### Want to see an example?
→ See `cardvaultindex/create-cardvaultindex-project.js`

### Need to understand the system?
→ See `denick/PROJECT_CREATION_SCRIPTS_GUIDE.md`

### Ready to create?
→ Share your project details below!

---

**Last Updated**: May 2026
**Version**: 1.0
