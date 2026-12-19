#!/usr/bin/env node

import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

const PROJECT_ID = 5;

const dbConfig = {
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: 'ProjectTracker',
  port: process.env.DB_PORT || 3306,
};

const TASKS = [
  { phase: 1, title: 'Set Up eBay Developer Account and API Keys', description: 'Create eBay developer account, register applications, obtain API keys, and configure OAuth2 authentication for CardSparky and CardVaultIndex.', type: 'Enhancement', status: 'Backlog', priority: 'Critical', shirt_size: 'M', assignee: 'Eric', est_hours: 8, plan: 'Register eBay developer account. Create separate applications for CardSparky and CardVaultIndex. Generate API keys and OAuth tokens. Document authentication flow.', model: 'Claude Haiku 4.5' },
  { phase: 1, title: 'Implement eBay OAuth2 Authentication Module', description: 'Build authentication module to handle eBay OAuth2 flow, token refresh, and secure credential storage.', type: 'Enhancement', status: 'Backlog', priority: 'Critical', shirt_size: 'L', assignee: 'Eric', est_hours: 16, plan: 'Create OAuth2 service. Implement token refresh logic. Add secure credential storage. Create authentication middleware.', model: 'Claude Haiku 4.5' },
  { phase: 1, title: 'Create eBay API Client Wrapper', description: 'Build reusable eBay API client wrapper with error handling, rate limiting, and request/response logging.', type: 'Enhancement', status: 'Backlog', priority: 'Critical', shirt_size: 'L', assignee: 'Eric', est_hours: 20, plan: 'Create API client class. Implement rate limiting. Add error handling and retry logic. Add request/response logging.', model: 'Claude Haiku 4.5' },
  { phase: 1, title: 'Set Up eBay API Testing Environment', description: 'Configure sandbox environment for testing eBay API calls before production deployment.', type: 'Enhancement', status: 'Backlog', priority: 'High', shirt_size: 'M', assignee: 'Eric', est_hours: 12, plan: 'Set up sandbox credentials. Create test data. Build test suite for API calls. Document testing procedures.', model: 'Claude Haiku 4.5' },
  { phase: 2, title: 'Implement eBay Listing Creation API Integration', description: 'Integrate eBay Trading API to create listings for cards from CardSparky and CardVaultIndex with title, description, images, and pricing.', type: 'Enhancement', status: 'Backlog', priority: 'Critical', shirt_size: 'XL', assignee: 'Eric', est_hours: 32, plan: 'Map card data to eBay listing format. Implement listing creation endpoint. Add image upload. Handle pricing and inventory.', model: 'Claude Haiku 4.5' },
  { phase: 2, title: 'Create Bulk Card Upload to eBay Feature', description: 'Build bulk upload functionality to push multiple cards from CardValue table to eBay with images and metadata.', type: 'Enhancement', status: 'Backlog', priority: 'Critical', shirt_size: 'XL', assignee: 'Eric', est_hours: 40, plan: 'Create batch processing system. Implement CSV/bulk import. Add progress tracking. Handle errors and retries.', model: 'Claude Haiku 4.5' },
  { phase: 2, title: 'Implement eBay Listing Update API', description: 'Create functionality to update existing eBay listings with new prices, quantities, and descriptions.', type: 'Enhancement', status: 'Backlog', priority: 'High', shirt_size: 'L', assignee: 'Eric', est_hours: 24, plan: 'Implement listing revision endpoint. Add inventory sync. Create update scheduling. Handle partial updates.', model: 'Claude Haiku 4.5' },
  { phase: 2, title: 'Implement eBay Listing Deletion API', description: 'Create functionality to end or delete listings from eBay when cards are sold or removed.', type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'M', assignee: 'Eric', est_hours: 12, plan: 'Implement listing end endpoint. Add batch deletion. Create audit trail. Handle edge cases.', model: 'Claude Haiku 4.5' },
  { phase: 3, title: 'Implement eBay Sold Listings Research API', description: 'Integrate eBay API to research previously sold cards of the same type, condition, and grade to inform pricing strategy.', type: 'Enhancement', status: 'Backlog', priority: 'High', shirt_size: 'L', assignee: 'Eric', est_hours: 28, plan: 'Create search endpoint for sold listings. Parse sold data. Calculate average prices. Store historical data.', model: 'Claude Haiku 4.5' },
  { phase: 3, title: 'Integrate Terapeak Research Data', description: 'Connect to Terapeak API to get market research data on card sales trends, pricing, and demand.', type: 'Enhancement', status: 'Backlog', priority: 'High', shirt_size: 'L', assignee: 'Eric', est_hours: 24, plan: 'Integrate Terapeak API. Parse market data. Create trend analysis. Build recommendation engine.', model: 'Claude Haiku 4.5' },
  { phase: 3, title: 'Create Advanced Card Pricing Analysis Engine', description: 'Build AI-powered pricing analysis that considers sold listings, market trends, condition, grade, and demand to recommend optimal pricing.', type: 'Enhancement', status: 'Backlog', priority: 'High', shirt_size: 'XL', assignee: 'Eric', est_hours: 40, plan: 'Collect pricing data. Build ML model. Create recommendation algorithm. Add A/B testing framework.', model: 'Claude Haiku 4.5' },
  { phase: 3, title: 'Implement Competitive Analysis Dashboard', description: 'Create dashboard showing competitor listings, pricing strategies, and market positioning for similar cards.', type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'L', assignee: 'Eric', est_hours: 28, plan: 'Scrape competitor data. Build comparison engine. Create visualization. Add alerts for price changes.', model: 'Claude Haiku 4.5' },
  { phase: 4, title: 'Create CardValue Table to eBay Migration Tool', description: 'Build tool to systematically migrate card data from IndCards CardValue table to eBay listings with images and URLs.', type: 'Enhancement', status: 'Backlog', priority: 'Critical', shirt_size: 'XL', assignee: 'Eric', est_hours: 48, plan: 'Map CardValue schema to eBay format. Implement data transformation. Add image handling. Create migration tracking.', model: 'Claude Haiku 4.5' },
  { phase: 4, title: 'Implement Bulk Image Upload to eBay', description: 'Create functionality to upload card images from CardValue table to eBay with proper formatting and optimization.', type: 'Enhancement', status: 'Backlog', priority: 'High', shirt_size: 'L', assignee: 'Eric', est_hours: 24, plan: 'Optimize images. Implement batch upload. Add CDN integration. Handle image failures.', model: 'Claude Haiku 4.5' },
  { phase: 4, title: 'Create eBay Listings Sync Table', description: 'Design and implement new database table to track cards pushed to eBay, their listing IDs, status, and sync history.', type: 'Enhancement', status: 'Backlog', priority: 'High', shirt_size: 'M', assignee: 'Eric', est_hours: 16, plan: 'Design schema. Create migration. Add indexes. Implement sync tracking.', model: 'Claude Haiku 4.5' },
  { phase: 4, title: 'Implement Bi-directional Data Sync', description: 'Create system to keep CardValue table and eBay listings synchronized in both directions.', type: 'Enhancement', status: 'Backlog', priority: 'High', shirt_size: 'L', assignee: 'Eric', est_hours: 32, plan: 'Create sync scheduler. Implement conflict resolution. Add audit logging. Handle edge cases.', model: 'Claude Haiku 4.5' },
  { phase: 5, title: 'Implement eBay Store Stats API Integration', description: 'Integrate eBay Store API to pull comprehensive store statistics including sales, views, and performance metrics.', type: 'Enhancement', status: 'Backlog', priority: 'High', shirt_size: 'L', assignee: 'Eric', est_hours: 24, plan: 'Integrate store stats API. Parse metrics. Create data models. Implement caching.', model: 'Claude Haiku 4.5' },
  { phase: 5, title: 'Create eBay Sales Dashboard', description: 'Build comprehensive dashboard showing eBay store sales, revenue, top-selling cards, and performance trends.', type: 'Enhancement', status: 'Backlog', priority: 'High', shirt_size: 'L', assignee: 'Eric', est_hours: 32, plan: 'Design dashboard layout. Implement charts and metrics. Add filters. Create real-time updates.', model: 'Claude Haiku 4.5' },
  { phase: 5, title: 'Implement eBay Views & Conversion Tracking', description: 'Track views, clicks, and conversion rates for each eBay listing to measure performance and ROI.', type: 'Enhancement', status: 'Backlog', priority: 'High', shirt_size: 'L', assignee: 'Eric', est_hours: 28, plan: 'Implement tracking system. Create analytics pipeline. Build reporting. Add attribution.', model: 'Claude Haiku 4.5' },
  { phase: 5, title: 'Create KPI Dashboard for Card Sales', description: 'Build KPI dashboard showing key metrics: sell-through rate, average selling price, days to sell, profit margin, and ROI.', type: 'Enhancement', status: 'Backlog', priority: 'High', shirt_size: 'L', assignee: 'Eric', est_hours: 32, plan: 'Define KPIs. Implement calculations. Create visualizations. Add benchmarking.', model: 'Claude Haiku 4.5' },
  { phase: 6, title: 'Build AI Sales Optimization Engine', description: 'Create AI system to analyze eBay sales data and provide recommendations to drive sales (pricing, timing, descriptions, images).', type: 'Enhancement', status: 'Backlog', priority: 'High', shirt_size: 'XL', assignee: 'Eric', est_hours: 48, plan: 'Collect training data. Build ML models. Create recommendation engine. Implement A/B testing.', model: 'Claude Haiku 4.5' },
  { phase: 6, title: 'Implement Demand Forecasting', description: 'Use historical sales data and market trends to forecast demand for specific cards and seasons.', type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'L', assignee: 'Eric', est_hours: 32, plan: 'Collect historical data. Build forecasting model. Create predictions. Validate accuracy.', model: 'Claude Haiku 4.5' },
  { phase: 6, title: 'Create Listing Optimization Recommendations', description: 'Analyze top-performing listings and provide AI recommendations for title, description, images, and pricing.', type: 'Enhancement', status: 'Backlog', priority: 'High', shirt_size: 'L', assignee: 'Eric', est_hours: 28, plan: 'Analyze top listings. Extract patterns. Create recommendations. Implement A/B testing.', model: 'Claude Haiku 4.5' },
  { phase: 6, title: 'Build Inventory Optimization System', description: 'Create system to recommend which cards to list, when to list them, and optimal quantities based on demand and inventory.', type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'L', assignee: 'Eric', est_hours: 32, plan: 'Analyze inventory. Build optimization model. Create recommendations. Implement automation.', model: 'Claude Haiku 4.5' },
  { phase: 7, title: 'Research Successful eBay Card Sellers', description: 'Conduct in-depth research on successful eBay card sellers to identify best practices, strategies, and tactics.', type: 'Enhancement', status: 'Backlog', priority: 'High', shirt_size: 'L', assignee: 'Eric', est_hours: 24, plan: 'Identify top sellers. Analyze their strategies. Document best practices. Create playbook.', model: 'Claude Haiku 4.5' },
  { phase: 7, title: 'Create Best Practices Documentation', description: 'Document comprehensive best practices for selling cards on eBay including pricing, descriptions, images, and customer service.', type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'M', assignee: 'Eric', est_hours: 16, plan: 'Research best practices. Document findings. Create guides. Add examples.', model: 'Claude Haiku 4.5' },
  { phase: 7, title: 'Implement Competitor Monitoring System', description: 'Build automated system to monitor competitor listings, pricing, and strategies to stay competitive.', type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'L', assignee: 'Eric', est_hours: 28, plan: 'Create monitoring system. Implement alerts. Build analysis engine. Create dashboards.', model: 'Claude Haiku 4.5' },
  { phase: 7, title: 'Create Common Mistakes Avoidance Guide', description: 'Document common mistakes made by eBay card sellers and provide guidance on how to avoid them.', type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'M', assignee: 'Eric', est_hours: 12, plan: 'Research common mistakes. Document findings. Create prevention strategies. Add case studies.', model: 'Claude Haiku 4.5' },
  { phase: 8, title: 'Build Advanced Sales Analytics Engine', description: 'Create comprehensive analytics system to analyze sales patterns, trends, and performance across all cards and categories.', type: 'Enhancement', status: 'Backlog', priority: 'High', shirt_size: 'XL', assignee: 'Eric', est_hours: 40, plan: 'Design analytics architecture. Implement data pipeline. Create analysis tools. Build visualizations.', model: 'Claude Haiku 4.5' },
  { phase: 8, title: 'Implement Custom Report Builder', description: 'Create tool to build custom reports with selected metrics, date ranges, filters, and export options.', type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'L', assignee: 'Eric', est_hours: 28, plan: 'Design report builder UI. Implement query engine. Add export options. Create templates.', model: 'Claude Haiku 4.5' },
  { phase: 8, title: 'Create Profitability Analysis Dashboard', description: 'Build dashboard showing profitability by card, category, seller, and time period with cost analysis.', type: 'Enhancement', status: 'Backlog', priority: 'High', shirt_size: 'L', assignee: 'Eric', est_hours: 32, plan: 'Design dashboard. Implement calculations. Create visualizations. Add drill-down capabilities.', model: 'Claude Haiku 4.5' },
  { phase: 8, title: 'Implement Automated Reporting & Alerts', description: 'Create automated reports and alerts for key metrics, anomalies, and opportunities.', type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'L', assignee: 'Eric', est_hours: 24, plan: 'Create report scheduler. Implement alert system. Add email delivery. Create notification rules.', model: 'Claude Haiku 4.5' },
  { phase: 9, title: 'Implement Automated Listing Refresh', description: 'Create automated system to refresh listings, update prices, and manage inventory based on rules and schedules.', type: 'Enhancement', status: 'Backlog', priority: 'High', shirt_size: 'L', assignee: 'Eric', est_hours: 28, plan: 'Create scheduler. Implement refresh logic. Add rule engine. Create monitoring.', model: 'Claude Haiku 4.5' },
  { phase: 9, title: 'Build CardSparky-eBay Integration', description: 'Integrate CardSparky platform with eBay APIs for seamless listing creation, management, and analytics.', type: 'Enhancement', status: 'Backlog', priority: 'Critical', shirt_size: 'XL', assignee: 'Eric', est_hours: 40, plan: 'Design integration architecture. Implement API endpoints. Create UI components. Add testing.', model: 'Claude Haiku 4.5' },
  { phase: 9, title: 'Build CardVaultIndex-eBay Integration', description: 'Integrate CardVaultIndex platform with eBay APIs for seamless listing creation, management, and analytics.', type: 'Enhancement', status: 'Backlog', priority: 'Critical', shirt_size: 'XL', assignee: 'Eric', est_hours: 40, plan: 'Design integration architecture. Implement API endpoints. Create UI components. Add testing.', model: 'Claude Haiku 4.5' },
  { phase: 9, title: 'Create Webhook System for Real-time Updates', description: 'Implement webhook system to receive real-time updates from eBay for sales, views, and listing changes.', type: 'Enhancement', status: 'Backlog', priority: 'High', shirt_size: 'L', assignee: 'Eric', est_hours: 24, plan: 'Design webhook architecture. Implement handlers. Add event processing. Create monitoring.', model: 'Claude Haiku 4.5' },
  { phase: 10, title: 'Create Comprehensive Test Suite', description: 'Build unit, integration, and end-to-end tests for all eBay API integrations and features.', type: 'Enhancement', status: 'Backlog', priority: 'High', shirt_size: 'L', assignee: 'Eric', est_hours: 32, plan: 'Write unit tests. Create integration tests. Build E2E tests. Set up CI/CD.', model: 'Claude Haiku 4.5' },
  { phase: 10, title: 'Create API Documentation', description: 'Write comprehensive documentation for all eBay API integration endpoints and features.', type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'M', assignee: 'Eric', est_hours: 16, plan: 'Document endpoints. Create examples. Add error codes. Build API reference.', model: 'Claude Haiku 4.5' },
  { phase: 10, title: 'Create User Documentation & Guides', description: 'Write user guides and documentation for using eBay integration features in CardSparky and CardVaultIndex.', type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'M', assignee: 'Eric', est_hours: 16, plan: 'Create user guides. Add screenshots. Build video tutorials. Create FAQ.', model: 'Claude Haiku 4.5' },
  { phase: 10, title: 'Deploy eBay Integration to Production', description: 'Deploy all eBay API integrations to production with monitoring, logging, and rollback procedures.', type: 'Enhancement', status: 'Backlog', priority: 'Critical', shirt_size: 'L', assignee: 'Eric', est_hours: 20, plan: 'Prepare deployment. Set up monitoring. Create rollback plan. Execute deployment.', model: 'Claude Haiku 4.5' },
];

async function createAllTasks() {
  console.log('\n╔════════════════════════════════════════════════════════════════╗');
  console.log('║  eBay APIs INTEGRATION TASKS - DIRECT DB CREATION              ║');
  console.log('║  Project 5: eBay APIs for CardSparky & CardVaultIndex          ║');
  console.log('╚════════════════════════════════════════════════════════════════╝\n');

  console.log(`📊 Total Tasks to Create: ${TASKS.length}`);
  console.log(`🎯 Project ID: ${PROJECT_ID}`);
  console.log(`🗄️  Database: ${dbConfig.database}\n`);

  let connection;
  try {
    connection = await mysql.createConnection(dbConfig);
    console.log('✅ Connected to database\n');

    let totalCreated = 0;
    let totalFailed = 0;

    for (let i = 0; i < TASKS.length; i++) {
      const task = TASKS[i];
      const taskNum = i + 1;
      const progressBar = `[${String(taskNum).padStart(2, ' ')}/${TASKS.length}]`;

      process.stdout.write(`${progressBar} ${task.title.substring(0, 50).padEnd(50, '.')} `);

      try {
        const query = `
          INSERT INTO tasks (
            project_id, title, description, type, status, priority, shirt_size, phase, assignee, est_hours, plan, model
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;

        const [result] = await connection.execute(query, [
          PROJECT_ID,
          task.title,
          task.description,
          task.type,
          task.status,
          task.priority,
          task.shirt_size,
          task.phase,
          task.assignee,
          task.est_hours,
          task.plan,
          task.model
        ]);

        console.log(`✅ ID: ${result.insertId}`);
        totalCreated++;
      } catch (error) {
        console.log(`❌ ${error.message}`);
        totalFailed++;
      }
    }

    console.log(`\n${'═'.repeat(64)}`);
    console.log(`✅ Successfully Created: ${totalCreated}`);
    console.log(`❌ Failed: ${totalFailed}`);
    console.log(`📋 Total: ${TASKS.length}`);
    console.log(`${'═'.repeat(64)}\n`);

    if (totalCreated === TASKS.length) {
      console.log('🎉 ALL TASKS CREATED SUCCESSFULLY!\n');
    }

    return { created: totalCreated, failed: totalFailed };
  } catch (error) {
    console.error('❌ Fatal error:', error.message);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
      console.log('✅ Database connection closed');
    }
  }
}

createAllTasks().catch(error => {
  console.error('Fatal error:', error);
  process.exit(1);
});
