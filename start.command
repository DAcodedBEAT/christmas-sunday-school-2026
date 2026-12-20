#!/bin/bash
cd "$(dirname "$0")" || exit 1
echo "Game (projector):  http://localhost:8000/"
echo "Host (laptop):     http://localhost:8000/host.html"
echo "Open both in the same Chrome. Close this window to stop the server."
exec caffeinate -d python3 tools/serve.py
