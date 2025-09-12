# PowerShell script to open Windows Terminal with multiple tabs for development

# Check if we're in the right directory
if (-not (Test-Path "package.json")) {
    Write-Error "Error: Please run this script from the project root directory"
    exit 1
}
if (-not (Test-Path "sentir")) {
    Write-Error "Error: Please run this script from the project root directory"
    exit 1
}
if (-not (Test-Path "sentir-api")) {
    Write-Error "Error: Please run this script from the project root directory"
    exit 1
}
if (-not (Test-Path "sentir-playground")) {
    Write-Error "Error: Please run this script from the project root directory"
    exit 1
}

# Check if Windows Terminal is available
$wtPath = Get-Command "wt.exe" -ErrorAction SilentlyContinue
if (-not $wtPath) {
    Write-Error "Error: Windows Terminal (wt.exe) not found. Please install Windows Terminal from Microsoft Store or GitHub"
    exit 1
}

Write-Host "Starting development environment in Windows Terminal..." -ForegroundColor Green

# Create Windows Terminal with multiple tabs using proper syntax
# According to Microsoft docs, use --% to stop PowerShell parsing and pass to wt


# Execute the Windows Terminal command
wt --% --size 180,45 -w sentir_dev -d ".\sentir-api" bun dev ; split-pane -d ".\sentir-playground" bun dev ; split-pane -H -d ".\sentir" bun dev

Write-Host "Windows Terminal opened with development tabs!" -ForegroundColor Green
