#!/bin/bash

# eBay APIs Project 5 - Task Creation via API
# Creates all 40 tasks for Project 5

PROJECT_ID=5
API_BASE="http://localhost:3001/api"

# Get auth token from environment or use default
AUTH_TOKEN="${AUTH_TOKEN:-}"

echo "╔════════════════════════════════════════════════════════════════╗"
echo "║  eBay APIs INTEGRATION TASKS - API CREATION                    ║"
echo "║  Project 5: eBay APIs for CardSparky & CardVaultIndex          ║"
echo "╚════════════════════════════════════════════════════════════════╝"
echo ""
echo "📊 Creating 40 tasks for Project 5..."
echo "🎯 API Base: $API_BASE"
echo ""

# Counter
CREATED=0
FAILED=0

# Function to create a task
create_task() {
  local title="$1"
  local description="$2"
  local priority="$3"
  local shirt_size="$4"
  local phase="$5"
  local est_hours="$6"
  local plan="$7"

  local payload=$(cat <<EOF
{
  "project_id": $PROJECT_ID,
  "title": "$title",
  "description": "$description",
  "type": "Enhancement",
  "status": "Backlog",
  "priority": "$priority",
  "shirt_size": "$shirt_size",
  "phase": $phase,
  "assignee": "Eric",
  "est_hours": $est_hours,
  "plan": "$plan",
  "model": "Claude Haiku 4.5"
}
EOF
)

  # Escape quotes in payload
  payload=$(echo "$payload" | sed 's/"/\\"/g')

  # Make API call
  response=$(curl -s -X POST "$API_BASE/pt/tasks" \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer $AUTH_TOKEN" \
    -d "$payload")

  # Check if successful
  if echo "$response" | grep -q '"ok":true'; then
    echo "✅ $title"
    ((CREATED++))
  else
    echo "❌ $title"
    ((FAILED++))
  fi
}

# Phase 1: eBay API Setup & Authentication
echo "PHASE 1: eBay API Setup & Authentication"
create_task "Set Up eBay Developer Account and API Keys" "Create eBay developer account, register applications, obtain API keys, and configure OAuth2 authentication for CardSparky and CardVaultIndex." "Critical" "M" 1 8 "Register eBay developer account. Create separate applications for CardSparky and CardVaultIndex. Generate API keys and OAuth tokens. Document authentication flow."
create_task "Implement eBay OAuth2 Authentication Module" "Build authentication module to handle eBay OAuth2 flow, token refresh, and secure credential storage." "Critical" "L" 1 16 "Create OAuth2 service. Implement token refresh logic. Add secure credential storage. Create authentication middleware."
create_task "Create eBay API Client Wrapper" "Build reusable eBay API client wrapper with error handling, rate limiting, and request/response logging." "Critical" "L" 1 20 "Create API client class. Implement rate limiting. Add error handling and retry logic. Add request/response logging."
create_task "Set Up eBay API Testing Environment" "Configure sandbox environment for testing eBay API calls before production deployment." "High" "M" 1 12 "Set up sandbox credentials. Create test data. Build test suite for API calls. Document testing procedures."

# Phase 2: Card Selling Integration
echo ""
echo "PHASE 2: Card Selling Integration"
create_task "Implement eBay Listing Creation API Integration" "Integrate eBay Trading API to create listings for cards from CardSparky and CardVaultIndex with title, description, images, and pricing." "Critical" "XL" 2 32 "Map card data to eBay listing format. Implement listing creation endpoint. Add image upload. Handle pricing and inventory."
create_task "Create Bulk Card Upload to eBay Feature" "Build bulk upload functionality to push multiple cards from CardValue table to eBay with images and metadata." "Critical" "XL" 2 40 "Create batch processing system. Implement CSV/bulk import. Add progress tracking. Handle errors and retries."
create_task "Implement eBay Listing Update API" "Create functionality to update existing eBay listings with new prices, quantities, and descriptions." "High" "L" 2 24 "Implement listing revision endpoint. Add inventory sync. Create update scheduling. Handle partial updates."
create_task "Implement eBay Listing Deletion API" "Create functionality to end or delete listings from eBay when cards are sold or removed." "Medium" "M" 2 12 "Implement listing end endpoint. Add batch deletion. Create audit trail. Handle edge cases."

# Phase 3: Card Research & Analytics
echo ""
echo "PHASE 3: Card Research & Analytics"
create_task "Implement eBay Sold Listings Research API" "Integrate eBay API to research previously sold cards of the same type, condition, and grade to inform pricing strategy." "High" "L" 3 28 "Create search endpoint for sold listings. Parse sold data. Calculate average prices. Store historical data."
create_task "Integrate Terapeak Research Data" "Connect to Terapeak API to get market research data on card sales trends, pricing, and demand." "High" "L" 3 24 "Integrate Terapeak API. Parse market data. Create trend analysis. Build recommendation engine."
create_task "Create Advanced Card Pricing Analysis Engine" "Build AI-powered pricing analysis that considers sold listings, market trends, condition, grade, and demand to recommend optimal pricing." "High" "XL" 3 40 "Collect pricing data. Build ML model. Create recommendation algorithm. Add A/B testing framework."
create_task "Implement Competitive Analysis Dashboard" "Create dashboard showing competitor listings, pricing strategies, and market positioning for similar cards." "Medium" "L" 3 28 "Scrape competitor data. Build comparison engine. Create visualization. Add alerts for price changes."

# Phase 4: Data Migration & Synchronization
echo ""
echo "PHASE 4: Data Migration & Synchronization"
create_task "Create CardValue Table to eBay Migration Tool" "Build tool to systematically migrate card data from IndCards CardValue table to eBay listings with images and URLs." "Critical" "XL" 4 48 "Map CardValue schema to eBay format. Implement data transformation. Add image handling. Create migration tracking."
create_task "Implement Bulk Image Upload to eBay" "Create functionality to upload card images from CardValue table to eBay with proper formatting and optimization." "High" "L" 4 24 "Optimize images. Implement batch upload. Add CDN integration. Handle image failures."
create_task "Create eBay Listings Sync Table" "Design and implement new database table to track cards pushed to eBay, their listing IDs, status, and sync history." "High" "M" 4 16 "Design schema. Create migration. Add indexes. Implement sync tracking."
create_task "Implement Bi-directional Data Sync" "Create system to keep CardValue table and eBay listings synchronized in both directions." "High" "L" 4 32 "Create sync scheduler. Implement conflict resolution. Add audit logging. Handle edge cases."

# Phase 5: Store Analytics & Dashboards
echo ""
echo "PHASE 5: Store Analytics & Dashboards"
create_task "Implement eBay Store Stats API Integration" "Integrate eBay Store API to pull comprehensive store statistics including sales, views, and performance metrics." "High" "L" 5 24 "Integrate store stats API. Parse metrics. Create data models. Implement caching."
create_task "Create eBay Sales Dashboard" "Build comprehensive dashboard showing eBay store sales, revenue, top-selling cards, and performance trends." "High" "L" 5 32 "Design dashboard layout. Implement charts and metrics. Add filters. Create real-time updates."
create_task "Implement eBay Views & Conversion Tracking" "Track views, clicks, and conversion rates for each eBay listing to measure performance and ROI." "High" "L" 5 28 "Implement tracking system. Create analytics pipeline. Build reporting. Add attribution."
create_task "Create KPI Dashboard for Card Sales" "Build KPI dashboard showing key metrics: sell-through rate, average selling price, days to sell, profit margin, and ROI." "High" "L" 5 32 "Define KPIs. Implement calculations. Create visualizations. Add benchmarking."

# Phase 6: AI-Powered Insights & Recommendations
echo ""
echo "PHASE 6: AI-Powered Insights & Recommendations"
create_task "Build AI Sales Optimization Engine" "Create AI system to analyze eBay sales data and provide recommendations to drive sales (pricing, timing, descriptions, images)." "High" "XL" 6 48 "Collect training data. Build ML models. Create recommendation engine. Implement A/B testing."
create_task "Implement Demand Forecasting" "Use historical sales data and market trends to forecast demand for specific cards and seasons." "Medium" "L" 6 32 "Collect historical data. Build forecasting model. Create predictions. Validate accuracy."
create_task "Create Listing Optimization Recommendations" "Analyze top-performing listings and provide AI recommendations for title, description, images, and pricing." "High" "L" 6 28 "Analyze top listings. Extract patterns. Create recommendations. Implement A/B testing."
create_task "Build Inventory Optimization System" "Create system to recommend which cards to list, when to list them, and optimal quantities based on demand and inventory." "Medium" "L" 6 32 "Analyze inventory. Build optimization model. Create recommendations. Implement automation."

# Phase 7: Competitive Intelligence & Best Practices
echo ""
echo "PHASE 7: Competitive Intelligence & Best Practices"
create_task "Research Successful eBay Card Sellers" "Conduct in-depth research on successful eBay card sellers to identify best practices, strategies, and tactics." "High" "L" 7 24 "Identify top sellers. Analyze their strategies. Document best practices. Create playbook."
create_task "Create Best Practices Documentation" "Document comprehensive best practices for selling cards on eBay including pricing, descriptions, images, and customer service." "Medium" "M" 7 16 "Research best practices. Document findings. Create guides. Add examples."
create_task "Implement Competitor Monitoring System" "Build automated system to monitor competitor listings, pricing, and strategies to stay competitive." "Medium" "L" 7 28 "Create monitoring system. Implement alerts. Build analysis engine. Create dashboards."
create_task "Create Common Mistakes Avoidance Guide" "Document common mistakes made by eBay card sellers and provide guidance on how to avoid them." "Medium" "M" 7 12 "Research common mistakes. Document findings. Create prevention strategies. Add case studies."

# Phase 8: Advanced Analytics & Reporting
echo ""
echo "PHASE 8: Advanced Analytics & Reporting"
create_task "Build Advanced Sales Analytics Engine" "Create comprehensive analytics system to analyze sales patterns, trends, and performance across all cards and categories." "High" "XL" 8 40 "Design analytics architecture. Implement data pipeline. Create analysis tools. Build visualizations."
create_task "Implement Custom Report Builder" "Create tool to build custom reports with selected metrics, date ranges, filters, and export options." "Medium" "L" 8 28 "Design report builder UI. Implement query engine. Add export options. Create templates."
create_task "Create Profitability Analysis Dashboard" "Build dashboard showing profitability by card, category, seller, and time period with cost analysis." "High" "L" 8 32 "Design dashboard. Implement calculations. Create visualizations. Add drill-down capabilities."
create_task "Implement Automated Reporting & Alerts" "Create automated reports and alerts for key metrics, anomalies, and opportunities." "Medium" "L" 8 24 "Create report scheduler. Implement alert system. Add email delivery. Create notification rules."

# Phase 9: Integration & Automation
echo ""
echo "PHASE 9: Integration & Automation"
create_task "Implement Automated Listing Refresh" "Create automated system to refresh listings, update prices, and manage inventory based on rules and schedules." "High" "L" 9 28 "Create scheduler. Implement refresh logic. Add rule engine. Create monitoring."
create_task "Build CardSparky-eBay Integration" "Integrate CardSparky platform with eBay APIs for seamless listing creation, management, and analytics." "Critical" "XL" 9 40 "Design integration architecture. Implement API endpoints. Create UI components. Add testing."
create_task "Build CardVaultIndex-eBay Integration" "Integrate CardVaultIndex platform with eBay APIs for seamless listing creation, management, and analytics." "Critical" "XL" 9 40 "Design integration architecture. Implement API endpoints. Create UI components. Add testing."
create_task "Create Webhook System for Real-time Updates" "Implement webhook system to receive real-time updates from eBay for sales, views, and listing changes." "High" "L" 9 24 "Design webhook architecture. Implement handlers. Add event processing. Create monitoring."

# Phase 10: Testing, Documentation & Deployment
echo ""
echo "PHASE 10: Testing, Documentation & Deployment"
create_task "Create Comprehensive Test Suite" "Build unit, integration, and end-to-end tests for all eBay API integrations and features." "High" "L" 10 32 "Write unit tests. Create integration tests. Build E2E tests. Set up CI/CD."
create_task "Create API Documentation" "Write comprehensive documentation for all eBay API integration endpoints and features." "Medium" "M" 10 16 "Document endpoints. Create examples. Add error codes. Build API reference."
create_task "Create User Documentation & Guides" "Write user guides and documentation for using eBay integration features in CardSparky and CardVaultIndex." "Medium" "M" 10 16 "Create user guides. Add screenshots. Build video tutorials. Create FAQ."
create_task "Deploy eBay Integration to Production" "Deploy all eBay API integrations to production with monitoring, logging, and rollback procedures." "Critical" "L" 10 20 "Prepare deployment. Set up monitoring. Create rollback plan. Execute deployment."

# Summary
echo ""
echo "════════════════════════════════════════════════════════════════"
echo "✅ Successfully Created: $CREATED"
echo "❌ Failed: $FAILED"
echo "📋 Total: 40"
echo "════════════════════════════════════════════════════════════════"
echo ""

if [ $CREATED -eq 40 ]; then
  echo "🎉 ALL TASKS CREATED SUCCESSFULLY!"
fi
