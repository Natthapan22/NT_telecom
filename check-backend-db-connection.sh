#!/bin/bash

# ============================================
# Backend-Database Connection Diagnostic Script
# ============================================
# Script สำหรับตรวจสอบปัญหาการเชื่อมต่อระหว่าง Backend และ PostgreSQL

set -e

echo "============================================"
echo "🔍 Backend-Database Connection Diagnostic"
echo "============================================"
echo ""

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# 1. Check Docker containers status
echo "============================================"
echo "1️⃣  Checking Docker Containers Status"
echo "============================================"
docker ps -a --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}" | grep -E "NAME|nt-|db"
echo ""

# 2. Check if containers are running
echo "============================================"
echo "2️⃣  Checking Running Containers"
echo "============================================"
if docker ps | grep -q "nt-backend"; then
  echo -e "${GREEN}✅ Backend container is running${NC}"
else
  echo -e "${RED}❌ Backend container is NOT running${NC}"
fi

if docker ps | grep -q "nt-db\|postgres"; then
  echo -e "${GREEN}✅ Database container is running${NC}"
else
  echo -e "${RED}❌ Database container is NOT running${NC}"
fi
echo ""

# 3. Check Docker network
echo "============================================"
echo "3️⃣  Checking Docker Network"
echo "============================================"
if docker network ls | grep -q "nt-network"; then
  echo -e "${GREEN}✅ Network 'nt-network' exists${NC}"
  echo ""
  echo "Containers in network:"
  docker network inspect nt-network --format '{{range .Containers}}{{.Name}} {{end}}' 2>/dev/null || echo "No containers found"
else
  echo -e "${RED}❌ Network 'nt-network' does NOT exist${NC}"
  echo "Creating network..."
  docker network create nt-network
  echo -e "${GREEN}✅ Network created${NC}"
fi
echo ""

# 4. Check backend logs for connection errors
echo "============================================"
echo "4️⃣  Backend Logs (Last 50 lines)"
echo "============================================"
echo -e "${YELLOW}Looking for connection errors...${NC}"
docker logs nt-backend --tail 50 2>&1 | grep -i -E "error|fail|timeout|connection|eai_again|getaddrinfo|refused" || echo "No obvious errors found in recent logs"
echo ""
echo "Full recent logs:"
docker logs nt-backend --tail 20
echo ""

# 5. Check database logs
echo "============================================"
echo "5️⃣  Database Logs (Last 30 lines)"
echo "============================================"
DB_CONTAINER=$(docker ps --format "{{.Names}}" | grep -E "nt-db|postgres" | head -1)
if [ -n "$DB_CONTAINER" ]; then
  echo "Database container: $DB_CONTAINER"
  docker logs "$DB_CONTAINER" --tail 30
else
  echo -e "${RED}❌ Database container not found${NC}"
fi
echo ""

# 6. Check backend environment variables
echo "============================================"
echo "6️⃣  Backend Environment Variables"
echo "============================================"
echo "DB_HOST:"
docker exec nt-backend env | grep DB_HOST || echo "DB_HOST not set"
echo ""
echo "DB_PORT:"
docker exec nt-backend env | grep DB_PORT || echo "DB_PORT not set"
echo ""
echo "DB_NAME:"
docker exec nt-backend env | grep DB_NAME || echo "DB_NAME not set"
echo ""
echo "DB_USER:"
docker exec nt-backend env | grep DB_USER || echo "DB_USER not set"
echo ""
echo "All DB_* variables:"
docker exec nt-backend env | grep "^DB_" || echo "No DB_* variables found"
echo ""

# 7. Test network connectivity from backend to database
echo "============================================"
echo "7️⃣  Testing Network Connectivity"
echo "============================================"
DB_HOST=$(docker exec nt-backend env | grep "^DB_HOST=" | cut -d'=' -f2 || echo "db")
echo "Testing connection from backend to database host: $DB_HOST"
echo ""

# Test DNS resolution
echo "DNS Resolution Test:"
if docker exec nt-backend nslookup "$DB_HOST" 2>/dev/null || docker exec nt-backend getent hosts "$DB_HOST" 2>/dev/null; then
  echo -e "${GREEN}✅ DNS resolution successful${NC}"
else
  echo -e "${RED}❌ DNS resolution failed${NC}"
fi
echo ""

# Test port connectivity
echo "Port Connectivity Test (5432):"
if docker exec nt-backend nc -zv "$DB_HOST" 5432 2>&1 || docker exec nt-backend timeout 2 bash -c "echo > /dev/tcp/$DB_HOST/5432" 2>/dev/null; then
  echo -e "${GREEN}✅ Port 5432 is reachable${NC}"
else
  echo -e "${RED}❌ Port 5432 is NOT reachable${NC}"
fi
echo ""

# 8. Check database container network
echo "============================================"
echo "8️⃣  Database Container Network Info"
echo "============================================"
if [ -n "$DB_CONTAINER" ]; then
  echo "Database container IP:"
  docker inspect "$DB_CONTAINER" --format '{{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}' 2>/dev/null || echo "Not found"
  echo ""
  echo "Database container networks:"
  docker inspect "$DB_CONTAINER" --format '{{range $key, $value := .NetworkSettings.Networks}}{{$key}} {{end}}' 2>/dev/null || echo "Not found"
fi
echo ""

# 9. Check backend container network
echo "============================================"
echo "9️⃣  Backend Container Network Info"
echo "============================================"
echo "Backend container IP:"
docker inspect nt-backend --format '{{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}' 2>/dev/null || echo "Not found"
echo ""
echo "Backend container networks:"
docker inspect nt-backend --format '{{range $key, $value := .NetworkSettings.Networks}}{{$key}} {{end}}' 2>/dev/null || echo "Not found"
echo ""

# 10. Test database connection directly
echo "============================================"
echo "🔟 Testing Database Connection"
echo "============================================"
if [ -n "$DB_CONTAINER" ]; then
  echo "Testing PostgreSQL connection from backend container:"
  DB_USER=$(docker exec nt-backend env | grep "^DB_USER=" | cut -d'=' -f2 || echo "postgres")
  DB_NAME=$(docker exec nt-backend env | grep "^DB_NAME=" | cut -d'=' -f2 || echo "mydata")
  
  echo "Attempting connection with:"
  echo "  Host: $DB_HOST"
  echo "  User: $DB_USER"
  echo "  Database: $DB_NAME"
  echo ""
  
  if docker exec nt-backend sh -c "PGPASSWORD=\$(echo \$DB_PASS || echo \$DB_PASSWORD || echo 'postgres') psql -h $DB_HOST -U $DB_USER -d $DB_NAME -c 'SELECT version();'" 2>&1; then
    echo -e "${GREEN}✅ Database connection successful!${NC}"
  else
    echo -e "${RED}❌ Database connection failed${NC}"
  fi
else
  echo -e "${RED}❌ Database container not found${NC}"
fi
echo ""

# 11. Check docker-compose.yml configuration
echo "============================================"
echo "1️⃣1️⃣  Docker Compose Configuration Check"
echo "============================================"
if [ -f "docker-compose.yml" ]; then
  echo "Checking docker-compose.yml:"
  echo ""
  echo "Database service name:"
  grep -A 5 "services:" docker-compose.yml | grep -E "^  [a-z-]+:" | head -3
  echo ""
  echo "Backend DB_HOST environment:"
  grep -A 20 "backend:" docker-compose.yml | grep -E "DB_HOST|host:" || echo "Not found"
  echo ""
  echo "Network configuration:"
  grep -A 5 "networks:" docker-compose.yml || echo "Not found"
else
  echo -e "${YELLOW}⚠️  docker-compose.yml not found in current directory${NC}"
fi
echo ""

# Summary
echo "============================================"
echo "📋 Summary & Recommendations"
echo "============================================"
echo ""

# Check if all containers are in the same network
BACKEND_NETWORKS=$(docker inspect nt-backend --format '{{range $key, $value := .NetworkSettings.Networks}}{{$key}} {{end}}' 2>/dev/null || echo "")
DB_NETWORKS=$(docker inspect "$DB_CONTAINER" --format '{{range $key, $value := .NetworkSettings.Networks}}{{$key}} {{end}}' 2>/dev/null || echo "")

if [ -n "$BACKEND_NETWORKS" ] && [ -n "$DB_NETWORKS" ]; then
  if echo "$BACKEND_NETWORKS" | grep -q "nt-network" && echo "$DB_NETWORKS" | grep -q "nt-network"; then
    echo -e "${GREEN}✅ Both containers are in 'nt-network'${NC}"
  else
    echo -e "${RED}❌ Containers are NOT in the same network${NC}"
    echo "Recommendation: Restart containers with docker-compose"
  fi
fi

echo ""
echo "Common issues and fixes:"
echo "1. If containers are not in the same network:"
echo "   docker-compose down && docker-compose up -d"
echo ""
echo "2. If DB_HOST is incorrect:"
echo "   Check .env file or docker-compose.yml"
echo ""
echo "3. If database is not ready:"
echo "   Wait a few seconds and check: docker logs nt-db"
echo ""
echo "4. If network doesn't exist:"
echo "   docker network create nt-network"
echo ""
echo "5. Restart services:"
echo "   docker-compose restart backend"
echo ""



























