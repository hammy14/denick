# Project Creation Template

This template provides a structured way to define projects with all required task fields for Project Tracker creation.

## Project Definition

```yaml
project:
  name: "Project Name"
  description: "Comprehensive project description"
  status: "Active"
  site_id: 1  # Update based on your site
```

## Task Template Structure

Each task should include:

```yaml
tasks:
  - title: "Task Title"
    description: "Detailed description of what needs to be done"
    type: "Enhancement"  # Enhancement, Bug, Feature, etc.
    status: "Backlog"    # Backlog, In Progress, In Review, Done
    priority: "High"     # Critical, High, Medium, Low
    shirt_size: "M"      # XS, S, M, L, XL
    assignee: "Eric"
    est_hours: 8         # Estimated hours for human
    actual_hours: 4      # Estimated hours for AI model
    plan: "Step-by-step implementation plan"
    model: "Claude Haiku 4.5"  # AI model being used
    phase: 1             # Phase number for phased approach
```

## Complete Example Project

```yaml
project:
  name: "CardVaultIndex - Educational & Trading Hub"
  description: "Transform CardVaultIndex into a comprehensive Pokémon card trading and education platform"
  status: "Active"
  site_id: 5

phases:
  phase_1:
    name: "Foundation"
    description: "Core educational content and infrastructure"
    duration: "Weeks 1-4"
    
  phase_2:
    name: "Marketplace Education"
    description: "Platform guides and best practices"
    duration: "Weeks 5-8"
    
  phase_3:
    name: "Flipping System"
    description: "Tools and calculators for card flipping"
    duration: "Weeks 9-12"

tasks:
  # Phase 1: Foundation
  - title: "Create Beginner Start Page"
    description: "Build comprehensive entry point for new users covering fundamental Pokémon card knowledge"
    type: "Enhancement"
    status: "Backlog"
    priority: "Critical"
    shirt_size: "L"
    assignee: "Eric"
    est_hours: 16
    actual_hours: 8
    plan: |
      1. Design page layout and information architecture
      2. Write content for each section (cards, sets, rarity, raw vs. graded, terminology)
      3. Create visual diagrams (rarity symbols, card anatomy)
      4. Build interactive glossary with search
      5. Implement collapsible sections
      6. Add internal links to related content
      7. Test on mobile and desktop
      8. Gather user feedback
    model: "Claude Haiku 4.5"
    phase: 1

  - title: "Create Card Identification Guide"
    description: "Build interactive guide teaching users how to read and interpret every element of a Pokémon card"
    type: "Enhancement"
    status: "Backlog"
    priority: "Critical"
    shirt_size: "L"
    assignee: "Eric"
    est_hours: 20
    actual_hours: 10
    plan: |
      1. Gather high-resolution card images
      2. Design interactive card diagram with hotspots
      3. Write detailed explanations for each element
      4. Create comparison images (1st Edition vs. Unlimited, etc.)
      5. Build clickable hotspot interface
      6. Add video walkthrough option
      7. Create mobile-friendly version
      8. Test with new users
    model: "Claude Haiku 4.5"
    phase: 1

  - title: "Create Condition Standards Page with Photo Examples"
    description: "Build visual condition grading guide with high-resolution photo examples for each condition tier"
    type: "Enhancement"
    status: "Backlog"
    priority: "Critical"
    shirt_size: "L"
    assignee: "Eric"
    est_hours: 18
    actual_hours: 9
    plan: |
      1. Photograph or source high-resolution examples for each condition
      2. Write detailed descriptions for each condition tier
      3. Create pricing impact chart (show value differences)
      4. Build side-by-side comparison interface
      5. Create condition assessment checklist
      6. Build interactive condition selector
      7. Add condition-to-price lookup tool
      8. Test with users
    model: "Claude Haiku 4.5"
    phase: 1

  # Phase 2: Marketplace Education
  - title: "Create Comprehensive Marketplace Guide"
    description: "Build detailed guides for each major trading platform with pros, cons, fees, and best use cases"
    type: "Enhancement"
    status: "Backlog"
    priority: "High"
    shirt_size: "XL"
    assignee: "Eric"
    est_hours: 24
    actual_hours: 12
    plan: |
      1. Research each platform (fees, policies, audience)
      2. Write detailed guide for each platform
      3. Create pros/cons comparison table
      4. Build fee breakdown calculator
      5. Create best use cases guide
      6. Add seller tips specific to each platform
      7. Include real examples
      8. Test calculator accuracy
      9. Gather user feedback
    model: "Claude Haiku 4.5"
    phase: 2

  - title: "Create Selling Checklist and Best Practices Guide"
    description: "Provide comprehensive step-by-step checklist for successful card sales"
    type: "Enhancement"
    status: "Backlog"
    priority: "High"
    shirt_size: "M"
    assignee: "Eric"
    est_hours: 14
    actual_hours: 7
    plan: |
      1. Create comprehensive checklist
      2. Write detailed tips for each item
      3. Create photo guidelines with examples
      4. Build shipping cost calculator
      5. Write template listing descriptions
      6. Create downloadable PDF
      7. Build interactive checklist interface
      8. Add platform-specific variations
      9. Test with sellers
    model: "Claude Haiku 4.5"
    phase: 2

  # Phase 3: Flipping System
  - title: "Build Interactive Flip Calculator Tool"
    description: "Create tool to calculate true profit from card flips with all costs factored in"
    type: "Enhancement"
    status: "Backlog"
    priority: "High"
    shirt_size: "M"
    assignee: "Eric"
    est_hours: 16
    actual_hours: 8
    plan: |
      1. Design calculator interface
      2. Build input form with validation
      3. Implement calculation logic
      4. Create output display
      5. Add preset marketplace fees
      6. Build scenario comparison feature
      7. Add sensitivity analysis
      8. Create saved flip history
      9. Test accuracy with real examples
    model: "Claude Haiku 4.5"
    phase: 3

  - title: "Create Raw to Grade Decision Framework"
    description: "Teach users when grading makes financial sense with decision framework"
    type: "Enhancement"
    status: "Backlog"
    priority: "High"
    shirt_size: "M"
    assignee: "Eric"
    est_hours: 14
    actual_hours: 7
    plan: |
      1. Create decision framework documentation
      2. Build decision flowchart
      3. Write real examples with calculations
      4. Create grade probability estimator
      5. Build grading cost lookup table
      6. Create graded value estimator
      7. Add interactive calculator
      8. Test with real cards
      9. Gather user feedback
    model: "Claude Haiku 4.5"
    phase: 3
```

## How to Use This Template

### 1. Copy and Customize
```bash
cp denick/.kiro/PROJECT_CREATION_TEMPLATE.md denick/.kiro/MY_PROJECT_SPEC.md
```

### 2. Fill in Your Project Details
- Update project name and description
- Define your phases
- Add your tasks with all fields

### 3. Use with Kiro Spec
Create a spec file that references this template:

```markdown
---
title: "Create My Project"
---

# Create My Project

## Overview
This spec creates a new project in Project Tracker with all tasks.

## Project Details

#[[file:denick/.kiro/PROJECT_CREATION_TEMPLATE.md]]

## Tasks to Execute

### Task 1: Create Project
- [ ] Validate project structure
- [ ] Create project in database
- [ ] Verify project ID

### Task 2: Create All Tasks
- [ ] Insert all tasks with correct fields
- [ ] Verify task count
- [ ] Check all fields populated

### Task 3: Verify in UI
- [ ] Open Project Tracker
- [ ] Confirm project visible
- [ ] Verify all tasks present
```

## Field Definitions

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| title | string | Yes | Clear, descriptive task name |
| description | string | Yes | Detailed explanation of task |
| type | enum | Yes | Enhancement, Bug, Feature, etc. |
| status | enum | Yes | Backlog, In Progress, In Review, Done |
| priority | enum | Yes | Critical, High, Medium, Low |
| shirt_size | enum | Yes | XS, S, M, L, XL |
| assignee | string | Yes | Person assigned (usually Eric) |
| est_hours | number | Yes | Estimated hours for human completion |
| actual_hours | number | Yes | Estimated hours for AI model completion |
| plan | string | Yes | Step-by-step implementation plan |
| model | string | Yes | AI model being used (e.g., Claude Haiku 4.5) |
| phase | number | Yes | Phase number for phased approach |

## Priority Guidelines

- **Critical**: Blocking other work, must be done first
- **High**: Important, should be done soon
- **Medium**: Important but not urgent
- **Low**: Nice to have, can be deferred

## Size Guidelines

- **XS**: 1-2 hours, trivial task
- **S**: 2-4 hours, small task
- **M**: 4-8 hours, medium task
- **L**: 8-16 hours, large task
- **XL**: 16+ hours, very large task

## Phase Approach

Break projects into phases for:
- Better tracking and progress visibility
- Incremental delivery
- Easier resource allocation
- Clear milestones

**Example phases:**
- Phase 1: Foundation (core features)
- Phase 2: Enhancement (additional features)
- Phase 3: Polish (refinement and optimization)
- Phase 4: Launch (final testing and deployment)

## AI Model Estimation

When estimating `actual_hours` for AI models:
- Consider model capabilities
- Factor in iteration and refinement
- Account for testing and validation
- Usually 40-60% of human estimate
- Claude Haiku 4.5 is fast for most tasks

## Tips for Success

1. **Be specific**: Detailed descriptions help with execution
2. **Break it down**: Smaller tasks are easier to track
3. **Realistic estimates**: Don't underestimate complexity
4. **Clear plans**: Step-by-step plans prevent rework
5. **Phase logically**: Group related tasks together
6. **Assign consistently**: Keep assignee consistent unless specified

## Example: Converting Bullet Points to Tasks

**Input (bullet points):**
```
- Create user dashboard
- Add authentication
- Build API endpoints
- Write documentation
```

**Output (structured tasks):**
```yaml
tasks:
  - title: "Create User Dashboard"
    description: "Build responsive dashboard showing user profile, recent activity, and quick actions"
    type: "Enhancement"
    status: "Backlog"
    priority: "High"
    shirt_size: "L"
    assignee: "Eric"
    est_hours: 16
    actual_hours: 8
    plan: |
      1. Design dashboard layout
      2. Create React components
      3. Integrate with API
      4. Add responsive styling
      5. Test on mobile/desktop
    model: "Claude Haiku 4.5"
    phase: 1

  - title: "Add Authentication"
    description: "Implement JWT-based authentication with login, logout, and session management"
    type: "Enhancement"
    status: "Backlog"
    priority: "Critical"
    shirt_size: "L"
    assignee: "Eric"
    est_hours: 20
    actual_hours: 10
    plan: |
      1. Design auth flow
      2. Create login/logout endpoints
      3. Implement JWT tokens
      4. Add session management
      5. Test security
    model: "Claude Haiku 4.5"
    phase: 1
```

---

**Last Updated**: May 2026
**Template Version**: 1.0
