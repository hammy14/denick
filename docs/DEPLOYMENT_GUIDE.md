# eBay APIs Project 6 - Deployment Guide

**Version**: 1.0.0  
**Last Updated**: May 26, 2026  
**Status**: Production Ready

---

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Pre-Deployment Checklist](#pre-deployment-checklist)
3. [Local Deployment](#local-deployment)
4. [Docker Deployment](#docker-deployment)
5. [Kubernetes Deployment](#kubernetes-deployment)
6. [Production Deployment](#production-deployment)
7. [Monitoring & Alerts](#monitoring--alerts)
8. [Rollback Procedures](#rollback-procedures)
9. [Troubleshooting](#troubleshooting)

---

## Prerequisites

### System Requirements
- Node.js 18+ or Docker
- MySQL 8.0+
- 2GB RAM minimum
- 10GB disk space

### Required Tools
- Git
- Docker (for containerized deployment)
- kubectl (for Kubernetes deployment)
- npm or yarn

### Environment Variables
```bash
# Database
DB_HOST=your_db_host
DB_USER=your_db_user
DB_PASSWORD=your_db_password
DB_PORT=3306

# Application
NODE_ENV=production
PORT=3000
LOG_LEVEL=info

# Authentication
JWT_SECRET=your_jwt_secret
OAUTH_CLIENT_ID=your_oauth_client_id
OAUTH_CLIENT_SECRET=your_oauth_client_secret

# External Services
REDIS_URL=redis://localhost:6379
ELASTICSEARCH_URL=http://localhost:9200
```

---

## Pre-Deployment Checklist

- [ ] All tests passing (npm run test)
- [ ] Build successful (npm run build)
- [ ] Code coverage > 80%
- [ ] No security vulnerabilities (npm audit)
- [ ] Documentation updated
- [ ] Database migrations prepared
- [ ] Environment variables configured
- [ ] Backup created
- [ ] Monitoring configured
- [ ] Rollback plan documented

---

## Local Deployment

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment
```bash
cp .env.example .env
# Edit .env with your configuration
```

### 3. Setup Database
```bash
# Run migrations
node scripts/create-phase9-tables.js

# Seed data (optional)
node scripts/seed-database.js
```

### 4. Build Application
```bash
npm run build
```

### 5. Start Server
```bash
npm start
```

### 6. Verify Deployment
```bash
curl http://localhost:3000/api/health
```

---

## Docker Deployment

### 1. Build Docker Image
```bash
docker build -t ebay-project-6:latest .
```

### 2. Run Container
```bash
docker run -d \
  --name ebay-project-6 \
  -p 3000:3000 \
  --env-file .env \
  -v /data/logs:/app/logs \
  ebay-project-6:latest
```

### 3. Verify Container
```bash
docker logs ebay-project-6
docker ps | grep ebay-project-6
```

### 4. Docker Compose (Multiple Services)
```bash
docker-compose up -d
```

---

## Kubernetes Deployment

### 1. Create Namespace
```bash
kubectl create namespace ebay-project-6
```

### 2. Create ConfigMap
```bash
kubectl create configmap ebay-config \
  --from-file=.env \
  -n ebay-project-6
```

### 3. Create Secrets
```bash
kubectl create secret generic ebay-secrets \
  --from-literal=db-password=$DB_PASSWORD \
  --from-literal=jwt-secret=$JWT_SECRET \
  -n ebay-project-6
```

### 4. Deploy Application
```bash
kubectl apply -f k8s-deployment.yaml -n ebay-project-6
```

### 5. Verify Deployment
```bash
kubectl get pods -n ebay-project-6
kubectl get services -n ebay-project-6
kubectl logs -f deployment/ebay-project-6 -n ebay-project-6
```

### 6. Scale Deployment
```bash
kubectl scale deployment ebay-project-6 --replicas=3 -n ebay-project-6
```

---

## Production Deployment

### Blue-Green Deployment

#### 1. Deploy to Green Environment
```bash
# Deploy new version to green
kubectl apply -f k8s-deployment-green.yaml

# Wait for health checks
kubectl wait --for=condition=ready pod \
  -l app=ebay-project-6-green \
  --timeout=300s
```

#### 2. Run Smoke Tests
```bash
./scripts/smoke-tests.sh green
```

#### 3. Switch Traffic
```bash
# Update service to point to green
kubectl patch service ebay-project-6 \
  -p '{"spec":{"selector":{"version":"green"}}}'
```

#### 4. Monitor
```bash
# Monitor metrics
kubectl top pods -n ebay-project-6
kubectl logs -f deployment/ebay-project-6-green
```

#### 5. Cleanup Blue
```bash
# After 1 hour, delete blue deployment
kubectl delete deployment ebay-project-6-blue
```

### Canary Deployment

#### 1. Deploy Canary
```bash
# Deploy to 10% of traffic
kubectl apply -f k8s-deployment-canary.yaml
```

#### 2. Monitor Metrics
```bash
# Check error rates, latency, etc.
kubectl logs -f deployment/ebay-project-6-canary
```

#### 3. Gradually Increase Traffic
```bash
# Increase to 25%
kubectl patch virtualservice ebay-project-6 \
  --type merge \
  -p '{"spec":{"hosts":[{"name":"ebay-project-6","http":[{"match":[{"uri":{"prefix":"/"}}],"route":[{"destination":{"host":"ebay-project-6-canary"},"weight":25},{"destination":{"host":"ebay-project-6-stable"},"weight":75}]}]}]}}'
```

#### 4. Full Rollout
```bash
# Move all traffic to canary
kubectl patch virtualservice ebay-project-6 \
  --type merge \
  -p '{"spec":{"hosts":[{"name":"ebay-project-6","http":[{"match":[{"uri":{"prefix":"/"}}],"route":[{"destination":{"host":"ebay-project-6-canary"},"weight":100}]}]}]}}'
```

---

## Monitoring & Alerts

### 1. Setup Prometheus
```bash
kubectl apply -f monitoring/prometheus.yaml
```

### 2. Setup Grafana
```bash
kubectl apply -f monitoring/grafana.yaml
```

### 3. Configure Alerts
```bash
kubectl apply -f monitoring/alert_rules.yaml
```

### 4. Key Metrics to Monitor
- Request latency (p50, p95, p99)
- Error rate
- CPU usage
- Memory usage
- Database connection pool
- Cache hit rate

---

## Rollback Procedures

### Immediate Rollback
```bash
# Rollback to previous version
kubectl rollout undo deployment/ebay-project-6

# Verify rollback
kubectl rollout status deployment/ebay-project-6
```

### Rollback to Specific Version
```bash
# List revision history
kubectl rollout history deployment/ebay-project-6

# Rollback to specific revision
kubectl rollout undo deployment/ebay-project-6 --to-revision=2
```

### Database Rollback
```bash
# Restore from backup
./scripts/restore-database.sh backup-2026-05-26.sql

# Verify data integrity
./scripts/verify-database.sh
```

---

## Troubleshooting

### Application Won't Start
```bash
# Check logs
docker logs ebay-project-6
kubectl logs deployment/ebay-project-6

# Check environment variables
docker exec ebay-project-6 env | grep DB_

# Check database connection
npm run test:db-connection
```

### High Memory Usage
```bash
# Check memory usage
docker stats ebay-project-6
kubectl top pods

# Restart container
docker restart ebay-project-6
kubectl rollout restart deployment/ebay-project-6
```

### Database Connection Issues
```bash
# Test connection
mysql -h $DB_HOST -u $DB_USER -p$DB_PASSWORD

# Check connection pool
curl http://localhost:3000/api/health/db
```

### Performance Issues
```bash
# Check slow queries
mysql -h $DB_HOST -u $DB_USER -p$DB_PASSWORD -e "SHOW PROCESSLIST;"

# Check indexes
mysql -h $DB_HOST -u $DB_USER -p$DB_PASSWORD -e "SHOW INDEX FROM workflows;"

# Analyze query performance
EXPLAIN SELECT * FROM workflows WHERE status = 'active';
```

---

## Post-Deployment

### 1. Verify Deployment
```bash
# Health check
curl http://your-domain/api/health

# API test
curl http://your-domain/api/ebay-ai/automation/workflows

# Database test
npm run test:db-connection
```

### 2. Run Smoke Tests
```bash
./scripts/smoke-tests.sh production
```

### 3. Monitor Metrics
```bash
# Check Grafana dashboard
# Monitor error rates, latency, etc.
```

### 4. Create Release Notes
```bash
# Document changes
./scripts/generate-release-notes.sh v1.0.0
```

---

## Maintenance

### Regular Backups
```bash
# Daily backup
0 2 * * * /scripts/backup-database.sh

# Weekly backup to S3
0 3 * * 0 /scripts/backup-to-s3.sh
```

### Database Optimization
```bash
# Weekly optimization
0 4 * * 0 /scripts/optimize-database.sh

# Analyze tables
ANALYZE TABLE workflows;
ANALYZE TABLE workflow_actions;
```

### Log Rotation
```bash
# Configure logrotate
/var/log/ebay-project-6/*.log {
  daily
  rotate 7
  compress
  delaycompress
  notifempty
  create 0640 app app
}
```

---

## Support

For deployment support, contact: devops@ebayproject6.com

---

**Last Updated**: May 26, 2026  
**Version**: 1.0.0

