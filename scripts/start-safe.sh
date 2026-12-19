#!/bin/bash

# Safe startup script with validation and health checks
# Usage: ./scripts/start-safe.sh

set -e

GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

print_header() {
  echo -e "\n${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
  echo -e "${BLUE}$1${NC}"
  echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}\n"
}

print_header "🚀 Safe Startup - Denick Backend"

# Step 1: Validate syntax
echo -e "${YELLOW}Step 1: Validating JavaScript syntax...${NC}"
if ! node scripts/validate-syntax.js; then
  echo -e "${RED}✗ Syntax validation failed!${NC}"
  exit 1
fi
echo -e "${GREEN}✓ Syntax validation passed${NC}\n"

# Step 2: Run linter
echo -e "${YELLOW}Step 2: Running ESLint...${NC}"
if ! npm run lint > /tmp/denick_lint.log 2>&1; then
  echo -e "${RED}✗ Linting failed! Check /tmp/denick_lint.log${NC}"
  echo -e "${YELLOW}Run 'npm run lint:fix' to auto-fix issues${NC}"
  exit 1
fi
echo -e "${GREEN}✓ Linting passed${NC}\n"

# Step 3: Start backend
echo -e "${YELLOW}Step 3: Starting backend server...${NC}"
node server.js > /tmp/denick_backend.log 2>&1 &
BACKEND_PID=$!
echo -e "${YELLOW}Backend PID: $BACKEND_PID${NC}"

# Step 4: Health check
echo -e "${YELLOW}Step 4: Waiting for server to be ready...${NC}"
if ! node scripts/health-check.js 3001 15; then
  echo -e "${RED}✗ Server failed to start!${NC}"
  echo -e "${YELLOW}Backend logs:${NC}"
  tail -20 /tmp/denick_backend.log
  kill $BACKEND_PID 2>/dev/null || true
  exit 1
fi

echo -e "\n${GREEN}✅ Backend started successfully!${NC}"
echo -e "${GREEN}✓ Backend: http://localhost:3001${NC}"
echo -e "${YELLOW}Logs: tail -f /tmp/denick_backend.log${NC}\n"

# Keep the process running
wait $BACKEND_PID
