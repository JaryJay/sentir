#!/usr/bin/env bash
# Starts all three development services in separate terminal tabs/windows.
# Falls back to running them concurrently in the same terminal if no supported
# terminal emulator is detected.

set -e

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

cd "$REPO_ROOT"

if [ ! -f "package.json" ] || [ ! -d "sentir" ] || [ ! -d "sentir-api" ]; then
    echo "Error: Please run this script from the project root directory" >&2
    exit 1
fi

# Try to open separate tabs in common terminal emulators
open_tabs() {
    if command -v gnome-terminal &>/dev/null; then
        gnome-terminal \
            --tab --title="sentir-api" -- bash -c "cd '$REPO_ROOT/sentir-api' && bun run dev; exec bash" \
            --tab --title="sentir" -- bash -c "cd '$REPO_ROOT/sentir' && pnpm dev; exec bash" \
            --tab --title="sentir-playground" -- bash -c "cd '$REPO_ROOT/sentir-playground' && bun run dev; exec bash"
        return 0
    fi

    if command -v osascript &>/dev/null; then
        # macOS: open new Terminal tabs
        osascript <<EOF
tell application "Terminal"
    activate
    do script "cd '$REPO_ROOT/sentir-api' && bun run dev"
    tell application "System Events" to keystroke "t" using command down
    do script "cd '$REPO_ROOT/sentir' && pnpm dev" in front window
    tell application "System Events" to keystroke "t" using command down
    do script "cd '$REPO_ROOT/sentir-playground' && bun run dev" in front window
end tell
EOF
        return 0
    fi

    return 1
}

if open_tabs; then
    echo "Development environment started in new terminal tabs."
else
    # Fallback: run all three services concurrently in this terminal
    echo "No supported terminal emulator found. Running services concurrently in this terminal."
    echo "Press Ctrl+C to stop all services."
    echo ""

    cleanup() {
        echo ""
        echo "Stopping all services..."
        kill "$API_PID" "$EXT_PID" "$PLAYGROUND_PID" 2>/dev/null || true
        wait "$API_PID" "$EXT_PID" "$PLAYGROUND_PID" 2>/dev/null || true
        echo "All services stopped."
    }
    trap cleanup INT TERM

    (cd "$REPO_ROOT/sentir-api" && bun run dev) &
    API_PID=$!

    (cd "$REPO_ROOT/sentir" && pnpm dev) &
    EXT_PID=$!

    (cd "$REPO_ROOT/sentir-playground" && bun run dev) &
    PLAYGROUND_PID=$!

    wait "$API_PID" "$EXT_PID" "$PLAYGROUND_PID"
fi
