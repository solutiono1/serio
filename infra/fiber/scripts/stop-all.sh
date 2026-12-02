#!/usr/bin/env bash
set -euo pipefail
for port in 8227 8228 8237 8238 8247 8248; do
  fuser -k "${port}/tcp" 2>/dev/null && echo "stopped :${port}" || true
done
