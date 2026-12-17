#!/bin/bash
# Runs ON the App VM. Pulls the latest code, builds an image tagged with the commit, swaps the container.
set -e
cd ~/safehold
git pull origin main
TAG=$(git rev-parse --short HEAD)
docker build -t safehold:$TAG .
docker rm -f safehold 2>/dev/null || true
docker run -d --name safehold -p 80:80 --restart unless-stopped safehold:$TAG
echo "Deployed version $TAG"
