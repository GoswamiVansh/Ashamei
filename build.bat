@echo off
setlocal

:: Builds the single Ashamei image (client + API) and pushes it to GHCR.
::
::   build.bat           -> pushes :latest
::   build.bat v1.2.0    -> pushes :v1.2.0 and :latest
::
:: The client is built inside the Dockerfile, so this needs only Docker.
:: One-time login, with a GitHub token that has write:packages:
::   docker login ghcr.io -u <github-username>
::
:: Override the target with IMAGE, e.g. set IMAGE=ghcr.io/goswamivansh/ashamei

:: Always run from the repo root, wherever this is called from.
cd /d "%~dp0" || exit /b 1

if "%IMAGE%"=="" set "IMAGE=ghcr.io/esg-global-partners/ashamei"
set "TAG=%~1"
if "%TAG%"=="" set "TAG=latest"

echo Building %IMAGE%:%TAG%...
docker build --platform linux/amd64 -t "%IMAGE%:%TAG%" -t "%IMAGE%:latest" . || exit /b 1

echo Pushing %IMAGE%:%TAG%...
docker push "%IMAGE%:%TAG%" || exit /b 1
if /i not "%TAG%"=="latest" (
    docker push "%IMAGE%:latest" || exit /b 1
)

echo Pushed %IMAGE%:%TAG%
