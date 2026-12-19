#!/bin/bash

# Stop all running servers
# Usage: ./scripts/stop-all-servers.sh

GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

print_header() {
  echo -e "\n${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
  echo -e "${BLUE}$1${NC}"
  echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}\n"
}

print_header "🛑 Stopping All Servers"

# Define ports
PORTS=(3001 5174 3002 51762 3003 5173 5001 5175 5002 3000 5007 5176)

STOPPED_COUNT=0
FAILED_COUNT=0

# Kill everything on a port: SIGTERM, wait for graceful exit, then SIGKILL.
free_port() {
  local port=$1
  # up to 3 passes
  for attempt in 1 2 3; do
    local pids
    pids=$(lsof -i :$port -t 2>/dev/null)
    [ -z "$pids" ] && return 0
    for PID in $pids; do
      if [ "$attempt" -eq 1 ]; then
        kill -15 "$PID" 2>/dev/null   # graceful first (lets Vite release the socket cleanly)
      else
        kill -9 "$PID" 2>/dev/null    # force on later passes
      fi
      if ! kill -0 "$PID" 2>/dev/null; then
        echo -e "  ${GREEN}✓ Stopped PID $PID${NC}"
        STOPPED_COUNT=$((STOPPED_COUNT + 1))
      fi
    done
    sleep 1   # give the OS time to release the socket
  done
  # Final check
  if lsof -i :$port -t > /dev/null 2>&1; then
    return 1
  fi
  return 0
}

for port in "${PORTS[@]}"; do
  if lsof -i :$port > /dev/null 2>&1; then
    echo -e "${YELLOW}Stopping port $port...${NC}"
    if ! free_port "$port"; then
      echo -e "  ${RED}✗ Port $port still in use after retries${NC}"
      FAILED_COUNT=$((FAILED_COUNT + 1))
    fi
  fi
done

# Settle delay so sockets are fully released before verification
sleep 2

echo ""
echo -e "${YELLOW}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "Stopped: ${GREEN}$STOPPED_COUNT${NC} processes"
if [ $FAILED_COUNT -gt 0 ]; then
  echo -e "Failed: ${RED}$FAILED_COUNT${NC} processes"
fi
echo -e "${YELLOW}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}\n"

# Verify all ports are free
echo -e "${YELLOW}Verifying all ports are free...${NC}\n"

ALL_FREE=true
for port in "${PORTS[@]}"; do
  if lsof -i :$port > /dev/null 2>&1; then
    echo -e "  ${RED}✗ Port $port is still in use${NC}"
    ALL_FREE=false
  else
    echo -e "  ${GREEN}✓ Port $port is free${NC}"
  fi
done

echo ""
if [ "$ALL_FREE" = true ]; then
  echo -e "${GREEN}✅ All servers stopped successfully!${NC}\n"
  exit 0
else
  echo -e "${RED}❌ Some servers are still running${NC}\n"
  exit 1
fi
