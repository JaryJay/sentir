:: You only need to run this file once

cd ./sentir-common
bun install
bun link
cd ..

pnpm --prefix ./sentir install
bun --prefix ./sentir-api install

:: Copy sentir-api env file if it doesn't exist yet
if not exist ".\sentir-api\.env" if exist ".\sentir-api\.env.example" (
    copy ".\sentir-api\.env.example" ".\sentir-api\.env"
    echo sentir-api/.env.example has been copied to sentir-api/.env
    echo Remember to add your GEMINI_API_KEY to sentir-api/.env
)
