#!/bin/zsh

# Check which servers are currently running
# Usage: ./scripts/check-running-servers.sh
# Compatible with zsh

GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -e "${YELLOW}🔍 Checking for running servers...${NC}\n"

# Define ports and their sites (zsh compatible)
PORTS=(3001 5174 3002 51762 3003 5173 5001 5175 5002 3000 5007 5176)
NAMES=("denick (backend)" "denick (frontend)" "cardvaultindex (backend)" "cardvaultindex (frontend)" "cardsparky (backend)" "cardsparky (frontend)" "casecipher (backend)" "casecipher (frontend)" "soccerbeacon (backend)" "soccerbeacon (frontend)" "darkhistoryamerica (backend)" "darkhistoryamerica (frontend)")

RUNNING_PORTS=()
STOPPED_PORTS=()

for i in {1..${#PORTS[@]}}; do
  port=$PORTS[$i]
  name=$NAMES[$i]
  
  if lsof -i :$port > /dev/null 2>&1; then
    RUNNING_PORTS+=($port)
  else
    STOPPED_PORTS+=($port)
  fi
done

# Display running servers
if [ ${#RUNNING_PORTS[@]} -gt 0 ]; then
  echo -e "${GREEN}✅ RUNNING SERVERS:${NC}"
  for port in "${RUNNING_PORTS[@]}"; do
    # Find the name for this port
    for i in {1..${#PORTS[@]}}; do
      if [ "$port" = "$PORTS[$i]" ]; then
        echo -e "  ${GREEN}✓${NC} Port $port - ${NAMES[$i]}"
        break
      fi
    done
  done
  echo ""
fi

# Display stopped servers
if [ ${#STOPPED_PORTS[@]} -gt 0 ]; then
  echo -e "${RED}❌ STOPPED SERVERS:${NC}"
  for port in "${STOPPED_PORTS[@]}"; do
    # Find the name for this port
    for i in {1..${#PORTS[@]}}; do
      if [ "$port" = "$PORTS[$i]" ]; then
        echo -e "  ${RED}✗${NC} Port $port - ${NAMES[$i]}"
        break
      fi
    done
  done
  echo ""
fi

# Summary
echo -e "${YELLOW}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "Running: ${#RUNNING_PORTS[@]}/12 servers"
echo -e "Stopped: ${#STOPPED_PORTS[@]}/12 servers"
echo -e "${YELLOW}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}\n"

# Show PIDs of running processes
if [ ${#RUNNING_PORTS[@]} -gt 0 ]; then
  echo -e "${YELLOW}Process details:${NC}"
  for port in "${RUNNING_PORTS[@]}"; do
    PID=$(lsof -i :$port -t)
    echo -e "  Port $port: PID $PID"
  done
  echo ""
fi
