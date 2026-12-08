# jenkins-web-app

A small full-stack demo application built to showcase a **Jenkins CI/CD pipeline**: automated testing, Docker image builds, and staged deployments to dev and production environments.

## Table of Contents

- [Overview](#overview)
- [Project Structure](#project-structure)
- [Tech Stack](#tech-stack)
- [Local Development](#local-development)
- [API Reference](#api-reference)
- [Testing](#testing)
- [Docker](#docker)
- [CI/CD Pipeline](#cicd-pipeline)
- [Environment Variables](#environment-variables)
- [Ports Reference](#ports-reference)

## Overview

The repository contains two services:

- **backend** – a dependency-free Node.js HTTP server exposing a health-check API.
- **frontend** – a static HTML page served by nginx that calls the backend and displays its status.

A `Jenkinsfile` drives the pipeline: it runs unit tests and sanity checks in parallel, builds Docker images for both services, then deploys containers to dev or prod depending on the branch.

## Project Structure

```
jenkins-web-app/
├── Jenkinsfile              # Pipeline definition (test → build → deploy)
├── README.md
├── backend/
│   ├── Dockerfile           # node:20-alpine image for the API
│   ├── package.json         # scripts: start, test
│   ├── server.js            # HTTP server (createServer factory)
│   └── server.test.js       # Node.js built-in test runner suites
└── frontend/
    ├── Dockerfile           # nginx:alpine image serving the UI
    └── index.html           # Static page that queries /api/health
```

## Tech Stack

| Component | Technology            |
| --------- | --------------------- |
| Backend   | Node.js 20 (built-in `http` and `node:test`) |
| Frontend  | Static HTML + nginx   |
| Containers| Docker                |
| CI/CD     | Jenkins (declarative pipeline) |

## Local Development

### Prerequisites

- Node.js 20+
- npm
- Docker (for containerised runs)
- Jenkins (for running the pipeline)

### Running the backend

```bash
cd backend
npm start          # starts the API on port 3000
```

The server prints a startup line when ready:

```
API returning on port 3000 (development)
```

### Running the frontend

The frontend is a single static file. Serve it with any static server, or open it directly in a browser:

```bash
cd frontend
# e.g. with Python
python3 -m http.server 8081
```

## Testing

Tests use the **Node.js built-in test runner** — no test dependencies to install.

```bash
cd backend
npm test           # runs `node --test`
```

Test coverage in `backend/server.test.js`:

| Test | What it verifies |
| ---- | ---------------- |
| `GET /api/health returns 200 and status ok` | Health endpoint status code, JSON content type, `status: ok`, and a string `environment` field |
| `unknown routes return 404 with a JSON error` | Unmatched routes respond `404` with `{ "error": "Not Found" }` |
| `responses include the CORS allow-origin header` | Every response carries `Access-Control-Allow-Origin: *` |

Each test starts its own server on an ephemeral port (`listen(0)`) and closes it in a `finally` block, so tests are isolated and can run in any order.

## Docker

### Build images

```bash
docker build -t webapp-backend ./backend
docker build -t webapp-frontend ./frontend
```

### Run containers

```bash
# Backend on host port 3001
docker run -d --name webapp-backend -e APP_ENV=dev -p 3001:3000 webapp-backend

# Frontend on host port 8081
docker run -d --name webapp-frontend -p 8081:80 webapp-frontend
```

## CI/CD Pipeline

The declarative pipeline in `Jenkinsfile` defines the following stages:

```
Test (parallel) ──► Build Docker Images ──► Deploy
   ├─ Backend Unit Tests                       ├─ dev branch → Deploy to Dev
   └─ Frontend Sanity Check                    └─ main branch → Deploy to Prod (manual approval)
```

### Stages

1. **Test** (parallel)
   - **Backend Unit Tests** – runs `npm test` inside a `node:20-alpine` container with the repository mounted as a volume.
   - **Frontend Sanity Check** – asserts `frontend/index.html` exists and contains the expected `CI/CD Demo App` marker.
2. **Build Docker Images** – builds `webapp-backend:${BRANCH}-${BUILD_NUMBER}` and `webapp-frontend:${BRANCH}-${BUILD_NUMBER}`.
3. **Deploy to Dev** – runs only on the `dev` branch. Recreates the `webapp-backend-dev` and `webapp-frontend-dev` containers.
4. **Deploy to Prod** – runs only on the `main` branch. Requires **manual approval** via a Jenkins `input` step before recreating the `webapp-backend-prod` and `webapp-frontend-prod` containers.
5. **Post (always)** – prunes dangling Docker images with `docker image prune -f`.

### Branch strategy

| Branch | Behaviour |
| ------ | --------- |
| `dev`  | Test → build → automatic deployment to the dev environment |
| `main` | Test → build → **gated** deployment to production |

## Environment Variables

| Variable    | Default       | Description                                  |
| ----------- | ------------- | -------------------------------------------- |
| `PORT`      | `3000`        | Port the backend HTTP server listens on      |
| `APP_ENV`   | `development` | Environment label returned by `/api/health`  |

Set `APP_ENV` per environment: the pipeline uses `APP_ENV=dev` for dev containers and `APP_ENV=production` for prod containers.

## Ports Reference

| Service  | Environment | Host Port | Container Port |
| -------- | ----------- | --------- | -------------- |
| Backend  | local       | 3000      | 3000           |
| Backend  | dev         | 3001      | 3000           |
| Backend  | prod        | 3000      | 3000           |
| Frontend | dev         | 8081      | 80             |
| Frontend | prod        | 8080      | 80             |
