param(
    [string]$Command = "help"
)

$ErrorActionPreference = "Stop"

# Load .env values if present
$EnvVars = @{
    DOCKER_NAME = "local-tanirantai"
    DB_USERNAME = "tanirantai_user"
    DB_DATABASE = "tanirantai"
}

if (Test-Path ".env") {
    Get-Content ".env" | ForEach-Object {
        $line = $_.Trim()
        if ($line -and -not $line.StartsWith("#") -and $line.Contains("=")) {
            $parts = $line.Split("=", 2)
            $key = $parts[0].Trim()
            $val = $parts[1].Trim().Trim('"').Trim("'")
            if ($EnvVars.ContainsKey($key) -and $val) {
                $EnvVars[$key] = $val
            }
        }
    }
}

$DOCKER_NAME = $EnvVars["DOCKER_NAME"]
$DB_USERNAME = $EnvVars["DB_USERNAME"]
$DB_DATABASE = $EnvVars["DB_DATABASE"]

function Invoke-Compose {
    param([string[]]$ComposeArgs)
    & docker compose -f docker-compose.local.yaml -p $DOCKER_NAME @ComposeArgs
    if ($LASTEXITCODE -ne 0) {
        exit $LASTEXITCODE
    }
}

switch ($Command.ToLower()) {
    "setup" {
        if (-not (Test-Path ".env")) {
            Copy-Item ".env.example" ".env"
            Write-Host "Created .env from .env.example" -ForegroundColor Green
        }
        Invoke-Compose @("up", "-d", "--build")
        Invoke-Compose @("exec", "web", "composer", "install", "--no-interaction", "--prefer-dist")
        Invoke-Compose @("exec", "web", "npm", "install")
        Invoke-Compose @("exec", "web", "php", "artisan", "key:generate")
        try { Invoke-Compose @("exec", "web", "php", "artisan", "storage:link") } catch {}
        Invoke-Compose @("exec", "web", "php", "artisan", "migrate", "--seed")
    }
    "ps" {
        Invoke-Compose @("ps")
    }
    { $_ -in "up", "serve" } {
        Invoke-Compose @("up", "-d")
        Invoke-Compose @("exec", "-d", "web", "npm", "run", "dev", "--", "--host")
        Write-Host "============================================" -ForegroundColor Cyan
        Write-Host " TaniRantai Local Environment Ready" -ForegroundColor Green
        Write-Host " App:     http://localhost:8000"
        Write-Host " Adminer: http://localhost:8080"
        Write-Host "============================================" -ForegroundColor Cyan
    }
    "down" {
        Invoke-Compose @("down")
    }
    "db-up" {
        Invoke-Compose @("up", "-d", "postgres", "adminer")
    }
    "db-down" {
        Invoke-Compose @("stop", "postgres", "adminer")
    }
    "migrate" {
        Invoke-Compose @("exec", "web", "php", "artisan", "migrate")
    }
    "db-fresh" {
        Invoke-Compose @("exec", "web", "sh", "-c", "php artisan migrate:fresh --force && php artisan optimize:clear && php artisan db:seed --force")
    }
    "shell" {
        Invoke-Compose @("exec", "-it", "web", "sh")
    }
    "db-cli" {
        Invoke-Compose @("exec", "-it", "postgres", "psql", "-U", $DB_USERNAME, "-d", $DB_DATABASE)
    }
    "schedule-run" {
        Invoke-Compose @("exec", "web", "php", "artisan", "schedule:run")
    }
    "logs" {
        Invoke-Compose @("logs", "-f")
    }
    default {
        Write-Host ""
        Write-Host "TaniRantai Local Development Runner (Windows PowerShell)" -ForegroundColor Green
        Write-Host "Usage: .\dev.ps1 <command>" -ForegroundColor Yellow
        Write-Host ""
        Write-Host "Available commands:"
        Write-Host "  setup         Copy .env, build containers, install deps, key:generate, migrate --seed"
        Write-Host "  ps            Show running containers"
        Write-Host "  up / serve    Start all containers & Vite dev server"
        Write-Host "  down          Stop and remove containers"
        Write-Host "  db-up         Start only PostgreSQL & Adminer"
        Write-Host "  db-down       Stop PostgreSQL & Adminer"
        Write-Host "  migrate       Run database migrations"
        Write-Host "  db-fresh      Fresh migrate, clear cache, and re-seed database"
        Write-Host "  shell         Enter interactive shell in web container"
        Write-Host "  db-cli        Enter PostgreSQL psql CLI"
        Write-Host "  schedule-run  Trigger Laravel scheduler manually"
        Write-Host "  logs          Tail container logs"
        Write-Host "  help          Show this help message"
        Write-Host ""
    }
}
