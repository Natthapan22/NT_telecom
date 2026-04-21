#!/bin/bash

# ============================================
# Build and Push Docker Images to Docker Hub
# ============================================
# Script สำหรับ build และ push images ไปยัง Docker Hub
# Usage: ./build-and-push.sh

set -e  # Exit on error

# Docker Hub username
DOCKER_USERNAME="natthapan"
IMAGE_PREFIX="${DOCKER_USERNAME}/project-nt"

# Image tags
BACKEND_TAG="${IMAGE_PREFIX}:backend-latest"
FRONTEND_TAG="${IMAGE_PREFIX}:frontend-latest"

# Platform
PLATFORM="linux/amd64"

echo "============================================"
echo "🚀 Building and Pushing Docker Images"
echo "============================================"
echo ""

# Check if logged in to Docker Hub
echo "📋 Checking Docker Hub login status..."
if ! docker info | grep -q "Username"; then
  echo "❌ Not logged in to Docker Hub"
  echo "Please login first:"
  echo "  docker login"
  exit 1
fi

echo "✅ Logged in to Docker Hub"
echo ""

# Build and Push Backend
echo "============================================"
echo "🔨 Building Backend Image"
echo "============================================"
echo "Image: ${BACKEND_TAG}"
echo "Platform: ${PLATFORM}"
echo ""

docker buildx build \
  --platform ${PLATFORM} \
  -f Dockerfile.backend \
  -t ${BACKEND_TAG} \
  --load .

echo ""
echo "✅ Backend image built successfully"
echo ""

echo "============================================"
echo "📤 Pushing Backend Image to Docker Hub"
echo "============================================"
docker push ${BACKEND_TAG}
echo "✅ Backend image pushed successfully"
echo ""

# Build and Push Frontend
echo "============================================"
echo "🔨 Building Frontend Image"
echo "============================================"
echo "Image: ${FRONTEND_TAG}"
echo "Platform: ${PLATFORM}"
echo ""

docker buildx build \
  --platform ${PLATFORM} \
  -f Dockerfile.frontend \
  -t ${FRONTEND_TAG} \
  --load .

echo ""
echo "✅ Frontend image built successfully"
echo ""

echo "============================================"
echo "📤 Pushing Frontend Image to Docker Hub"
echo "============================================"
docker push ${FRONTEND_TAG}
echo "✅ Frontend image pushed successfully"
echo ""

echo "============================================"
echo "✅ All images built and pushed successfully!"
echo "============================================"
echo ""
echo "Images pushed:"
echo "  - ${BACKEND_TAG}"
echo "  - ${FRONTEND_TAG}"
echo ""
echo "You can now pull these images on your Ubuntu server:"
echo "  docker pull ${BACKEND_TAG}"
echo "  docker pull ${FRONTEND_TAG}"
echo ""





























