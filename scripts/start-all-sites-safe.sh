#!/bin/bash

# Safe startup script for ALL sites with validation
# Validates all sites before starting any of them
# Usage: ./scripts/start-all-sites-safe.sh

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

print_header "🚀 Safe Startup - ALL SITES"

# Step 1: Validate all sites
echo -e "${YELLOW}Step 1: Validating syntax for all sites...${NC}"
if ! node denick/scripts/validate-all-sites.js; then
  echo -e "${RED}✗ Syntax validation failed!${NC}"
  exit 1
fi
echo -e "${GREEN}✓ All sites have valid syntax${NC}\n"

# Step 2: Start all sites
echo -e "${YELLOW}Step 2: Starting all sites...${NC}"
./denick/start-all-sites.sh all

echo -e "\n${GREEN}✅ All sites started successfully!${NC}"
