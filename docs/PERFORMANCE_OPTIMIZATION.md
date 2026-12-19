# eBay APIs Project 6 - Performance Optimization Guide

**Version**: 1.0.0  
**Last Updated**: May 26, 2026  
**Status**: Production Ready

---

## Table of Contents

1. [Database Optimization](#database-optimization)
2. [Caching Strategy](#caching-strategy)
3. [API Performance](#api-performance)
4. [Load Balancing](#load-balancing)
5. [Auto-Scaling](#auto-scaling)
6. [Monitoring & Profiling](#monitoring--profiling)
7. [Performance Benchmarks](#performance-benchmarks)

---

## Database Optimization

### Query Optimization

#### 1. Add Indexes
```sql
-- Workflow queries
CREATE INDEX idx_workflows_status ON workflows(status);
CREATE INDEX idx_workflows_trigger_type ON workflows(trigger_type);
CREATE INDEX idx_workflow_actions_workflow_id ON workflow_actions(workflow_id);

-- Shipping queries
CREATE INDEX idx_shipments_order_id ON shipments(order_id);
CREATE INDEX idx_shipments_tracking_number ON shipments(tracking_number);
CREATE INDEX idx_tracking_info_shipment_id ON tracking_info(shipment_id);

-- Channel queries
CREATE INDEX idx_channel_listings_channel_id ON channel_listings(channel_id);
CREATE INDEX idx_channel_inventory_channel_id ON channel_inventory(channel_id);
CREATE INDEX idx_channel_orders_channel_id ON channel_orders(channel_id);

-- Notification queries
CREATE INDEX idx_notifications_user_id ON notifications(user_id);
CREATE INDEX idx_notifications_created_at ON notifications(created_at);
CREATE INDEX idx_notification_history_notification_id ON notification_history(notification_id);
```

#### 2. Query Analysis
```sql
-- Analyze slow queries
EXPLAIN SELECT * FROM workflows WHERE status = 'active' AND trigger_type = 'schedule';

-- Use EXPLAIN EXTENDED for more details
EXPLAIN EXTENDED SELECT * FROM workflow_actions WHERE workflow_id = 1;

-- Check query execution time
SET SESSION sql_mode='STRICT_TRANS_TABLES';
SELECT SQL_CALC_FOUND_ROWS * FROM workflows LIMIT 10;
```

#### 3. Connection Pooling
```javascript
// Configure connection pool
const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  enableKeepAlive: true,
  keepAliveInitialDelayMs: 0
})
```

#### 4. Batch Operations
```javascript
// Instead of individual inserts
for (const item of items) {
  await conn.query('INSERT INTO table VALUES (?)', [item])
}

// Use batch insert
const values = items.map(item => [item.field1, item.field2])
await conn.query('INSERT INTO table (field1, field2) VALUES ?', [values])
```

---

## Caching Strategy

### 1. Redis Caching

#### Setup Redis
```bash
# Docker
docker run -d -p 6379:6379 redis:latest

# Or install locally
brew install redis
redis-server
```

#### Implement Caching
```javascript
import redis from 'redis'

const client = redis.createClient({
  host: process.env.REDIS_HOST || 'localhost',
  port: process.env.REDIS_PORT || 6379
})

// Cache workflow data
async function getWorkflowCached(workflowId) {
  const cacheKey = `workflow:${workflowId}`
  
  // Check cache
  const cached = await client.get(cacheKey)
  if (cached) return JSON.parse(cached)
  
  // Get from database
  const workflow = await getWorkflow(workflowId)
  
  // Store in cache (1 hour TTL)
  await client.setex(cacheKey, 3600, JSON.stringify(workflow))
  
  return workflow
}

// Invalidate cache on update
async function updateWorkflow(workflowId, updates) {
  const result = await updateWorkflowDb(workflowId, updates)
  
  // Invalidate cache
  await client.del(`workflow:${workflowId}`)
  
  return result
}
```

### 2. API Response Caching

```javascript
// Cache GET requests
app.get('/api/ebay-ai/workflows', async (req, res) => {
  const cacheKey = `workflows:${JSON.stringify(req.query)}`
  
  // Check cache
  const cached = await redis.get(cacheKey)
  if (cached) {
    res.set('X-Cache', 'HIT')
    return res.json(JSON.parse(cached))
  }
  
  // Get data
  const workflows = await getWorkflows(req.query)
  
  // Cache for 5 minutes
  await redis.setex(cacheKey, 300, JSON.stringify(workflows))
  
  res.set('X-Cache', 'MISS')
  res.json(workflows)
})
```

### 3. Cache Invalidation

```javascript
// Pattern-based invalidation
async function invalidateWorkflowCache(workflowId) {
  const pattern = `workflow:${workflowId}:*`
  const keys = await redis.keys(pattern)
  
  if (keys.length > 0) {
    await redis.del(...keys)
  }
}

// Time-based invalidation
async function invalidateExpiredCache() {
  // Redis handles TTL automatically
  // Set TTL when caching
  await redis.setex(key, 3600, value) // 1 hour
}
```

---

## API Performance

### 1. Response Compression

```javascript
import compression from 'compression'

app.use(compression({
  level: 6,
  threshold: 1024,
  filter: (req, res) => {
    if (req.headers['x-no-compression']) {
      return false
    }
    return compression.filter(req, res)
  }
}))
```

### 2. Pagination

```javascript
// Always paginate large result sets
app.get('/api/ebay-ai/workflows', async (req, res) => {
  const page = parseInt(req.query.page) || 1
  const limit = Math.min(parseInt(req.query.limit) || 50, 100)
  const offset = (page - 1) * limit
  
  const [workflows, [{ total }]] = await Promise.all([
    conn.query('SELECT * FROM workflows LIMIT ? OFFSET ?', [limit, offset]),
    conn.query('SELECT COUNT(*) as total FROM workflows')
  ])
  
  res.json({
    data: workflows,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit)
    }
  })
})
```

### 3. Lazy Loading

```javascript
// Load related data on demand
async function getWorkflow(workflowId) {
  const workflow = await conn.query(
    'SELECT * FROM workflows WHERE id = ?',
    [workflowId]
  )
  
  // Don't load actions by default
  // Load only when requested
  return workflow
}

// Separate endpoint for actions
app.get('/api/ebay-ai/workflow/:id/actions', async (req, res) => {
  const actions = await conn.query(
    'SELECT * FROM workflow_actions WHERE workflow_id = ?',
    [req.params.id]
  )
  res.json(actions)
})
```

---

## Load Balancing

### 1. Nginx Configuration

```nginx
upstream ebay_backend {
  least_conn;
  server app1:3000 weight=1;
  server app2:3000 weight=1;
  server app3:3000 weight=1;
  
  keepalive 32;
}

server {
  listen 80;
  server_name api.ebayproject6.com;
  
  location / {
    proxy_pass http://ebay_backend;
    proxy_http_version 1.1;
    proxy_set_header Connection "";
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    
    # Timeouts
    proxy_connect_timeout 60s;
    proxy_send_timeout 60s;
    proxy_read_timeout 60s;
  }
}
```

### 2. Health Checks

```javascript
// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date(),
    uptime: process.uptime(),
    memory: process.memoryUsage()
  })
})

// Readiness check
app.get('/api/ready', async (req, res) => {
  try {
    // Check database
    await conn.query('SELECT 1')
    
    // Check cache
    await redis.ping()
    
    res.json({ ready: true })
  } catch (error) {
    res.status(503).json({ ready: false, error: error.message })
  }
})
```

---

## Auto-Scaling

### 1. Kubernetes HPA

```yaml
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: ebay-project-6-hpa
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: ebay-project-6
  minReplicas: 2
  maxReplicas: 10
  metrics:
  - type: Resource
    resource:
      name: cpu
      target:
        type: Utilization
        averageUtilization: 70
  - type: Resource
    resource:
      name: memory
      target:
        type: Utilization
        averageUtilization: 80
  behavior:
    scaleDown:
      stabilizationWindowSeconds: 300
      policies:
      - type: Percent
        value: 50
        periodSeconds: 60
    scaleUp:
      stabilizationWindowSeconds: 0
      policies:
      - type: Percent
        value: 100
        periodSeconds: 30
```

### 2. Custom Metrics

```javascript
// Track custom metrics
const promClient = require('prom-client')

const requestDuration = new promClient.Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds',
  labelNames: ['method', 'route', 'status_code'],
  buckets: [0.1, 0.5, 1, 2, 5]
})

app.use((req, res, next) => {
  const start = Date.now()
  
  res.on('finish', () => {
    const duration = (Date.now() - start) / 1000
    requestDuration
      .labels(req.method, req.route?.path || req.path, res.statusCode)
      .observe(duration)
  })
  
  next()
})
```

---

## Monitoring & Profiling

### 1. Performance Monitoring

```javascript
// Monitor response times
app.use((req, res, next) => {
  const start = process.hrtime()
  
  res.on('finish', () => {
    const [seconds, nanoseconds] = process.hrtime(start)
    const duration = seconds * 1000 + nanoseconds / 1000000
    
    if (duration > 1000) {
      console.warn(`Slow request: ${req.method} ${req.path} took ${duration}ms`)
    }
  })
  
  next()
})
```

### 2. Database Profiling

```javascript
// Log slow queries
const slowQueryThreshold = 1000 // 1 second

conn.on('query', (query) => {
  const start = Date.now()
  
  query.on('result', () => {
    const duration = Date.now() - start
    if (duration > slowQueryThreshold) {
      console.warn(`Slow query (${duration}ms): ${query.sql}`)
    }
  })
})
```

---

## Performance Benchmarks

### Target Metrics
- **API Response Time**: < 200ms (p95)
- **Database Query Time**: < 100ms (p95)
- **Cache Hit Rate**: > 80%
- **Error Rate**: < 0.1%
- **Throughput**: > 1,000 requests/second

### Benchmark Tests

```bash
# Load testing with Apache Bench
ab -n 10000 -c 100 http://localhost:3000/api/ebay-ai/workflows

# Load testing with wrk
wrk -t12 -c400 -d30s http://localhost:3000/api/ebay-ai/workflows

# Load testing with k6
k6 run load-test.js
```

---

## Optimization Checklist

- [ ] Database indexes created
- [ ] Query optimization completed
- [ ] Connection pooling configured
- [ ] Redis caching implemented
- [ ] API response compression enabled
- [ ] Pagination implemented
- [ ] Load balancing configured
- [ ] Auto-scaling policies set
- [ ] Health checks implemented
- [ ] Monitoring configured
- [ ] Performance benchmarks met

---

**Last Updated**: May 26, 2026  
**Version**: 1.0.0

