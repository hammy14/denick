#!/bin/zsh

# Master startup script for all sites
# Usage: ./scripts/startup-all.sh
# This is a zsh script - run with: zsh scripts/startup-all.sh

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

print_step() {
  echo -e "\n${YELLOW}▶ $1${NC}"
}

print_success() {
  echo -e "${GREEN}✓ $1${NC}"
}

print_error() {
  echo -e "${RED}✗ $1${NC}"
}

# Change to script directory
SCRIPT_DIR="$(cd "$(dirname "${(%):-%N}")" && pwd)"
ROOT_DIR="$(dirname "$SCRIPT_DIR")"
cd "$ROOT_DIR"

print_header "🚀 Multi-Site Startup Sequence"

# Step 1: Check current status
print_step "Checking running servers..."
if command -v zsh > /dev/null; then
  zsh "$SCRIPT_DIR/check-running-servers.sh"
else
  print_error "zsh not found"
  exit 1
fi

# Step 2: Stop all servers
print_step "Stopping any running servers..."
if bash "$SCRIPT_DIR/stop-all-servers.sh"; then
  print_success "All servers stopped"
else
  print_error "Some ports were still busy — sites will force-free their own ports on start"
fi

sleep 2

# Step 3: Validate syntax
print_step "Validating JavaScript syntax..."
if node "$SCRIPT_DIR/validate-all-sites.js"; then
  print_success "All sites have valid syntax"
else
  print_error "Syntax validation reported issues — continuing; failing sites are skipped individually"
fi

# Step 4: Start all sites
print_step "Starting all sites..."
if bash "$ROOT_DIR/start-all-sites.sh" all; then
  print_success "All sites started"
else
  print_error "Failed to start sites"
  exit 1
fi

# Step 5: Wait for servers to boot
print_step "Waiting for servers to boot (30 seconds)..."
for i in {30..1}; do
  printf "\r⏳ Waiting... $i seconds remaining"
  sleep 1
done
echo ""

# Step 6: Final status check
print_step "Final status check..."
zsh "$SCRIPT_DIR/check-running-servers.sh"

# Step 7: Health check
print_step "Running health checks..."
echo ""

# Check denick backend
if node "$SCRIPT_DIR/health-check.js" 3001 5 > /dev/null 2>&1; then
  print_success "denick backend (port 3001) is healthy"
else
  echo -e "${YELLOW}⚠ denick backend (port 3001) - still starting or not responding${NC}"
fi

# Summary
echo -e "\n${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${GREEN}✅ Startup sequence complete!${NC}"
echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}\n"

echo "Frontend URLs:"
echo "  • denick:                http://localhost:5174"
echo "  • cardsparky:            http://localhost:5173"
echo "  • casecipher:            http://localhost:5175"
echo "  • cardvaultindex:        http://localhost:51762"
echo "  • soccerbeacon:          http://localhost:3000"
echo "  • darkhistoryamerica:    http://localhost:5176"
echo ""
echo "Backend URLs:"
echo "  • denick:                http://localhost:3001"
echo "  • cardvaultindex:        http://localhost:3002"
echo "  • cardsparky:            http://localhost:3003"
echo "  • casecipher:            http://localhost:5001"
echo "  • soccerbeacon:          http://localhost:5002"
echo "  • darkhistoryamerica:    http://localhost:5007"
echo ""
