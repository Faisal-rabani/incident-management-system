# Incident Management System (IMS)

A production-grade Incident Management System built with Node.js (Express) and React.
It ingests high-volume signals, processes them asynchronously through RabbitMQ, debounces repeated signals, creates incidents in MySQL, stores raw signals in MongoDB, and caches real-time state in Redis.

## Architecture

```mermaid
flowchart LR
  A[Signal Source / API Client] -->|POST /signals| B(Backend API)
  B -->|publish| C[RabbitMQ]
  C -->|consume| D[Signal Worker]
  D -->|store metadata| E[MySQL: incidents + rca]
  D -->|store raw payload| F[MongoDB: signals]
  D -->|cache debounce| G[Redis]
  D -->|broadcast| H[WebSocket]
  B -->|GET /incidents| I[Frontend React]
  B -->|GET /health| I
  I -->|optional| H
```

## Current Implementation Summary

- Backend: `backend/server.js`, Express API, health checks, rate limiting, RabbitMQ queueing
- Worker: `backend/workers/signalWorker.js`, async signal processing, retries, debouncing
- Storage:
  - MongoDB raw signals via Mongoose
  - MySQL incidents + RCA via Sequelize
- Cache: Redis used for debouncing and dashboard caching
- Frontend: React app with navigation, layout, WebSocket support, and API client layer

## Key Features

- Signal ingestion endpoint: `POST /signals`
- Rate limiting for ingestion and API requests
- RabbitMQ queue for async processing
- Debounce identical component signals for 10 seconds to avoid duplicate incidents
- Incident state machine: `OPEN → INVESTIGATING → RESOLVED → CLOSED`
- Enforced RCA before closing incidents
- MTTR calculation when resolving/closing incidents
- Health endpoint: `GET /health`
- Throughput logging every 5 seconds

## Service Contracts

### Backend APIs

#### Health
- `GET /health`
- Returns service health for MongoDB, MySQL, Redis, RabbitMQ, and WebSocket clients.

#### Signal ingestion
- `POST /signals`
- Request body:
  - `component_id` (string, required)
  - `type` (optional: db, database, cache, redis, api, service, gateway, http, unknown)
  - `message` (optional string)
- Response: `202 Accepted`
- Rate limited using Redis-backed limiter.

#### Batch signal ingestion
- `POST /signals/batch`
- Request body: `{ signals: [ ... ] }`
- Accepts up to 500 signals per request.

#### Incident listing
- `GET /incidents`
- Optional query params: `status`, `severity`, `component_id`

#### Incident detail
- `GET /incidents/:id`
- Returns incident metadata plus linked signals from MongoDB.

#### Update incident status
- `PATCH /incidents/:id/status`
- Request body: `{ status: 'OPEN' | 'INVESTIGATING' | 'RESOLVED' | 'CLOSED' }`
- Cannot move to `CLOSED` without an existing RCA.

#### Submit RCA
- `POST /incidents/:id/rca`
- Request body fields:
  - `root_cause_category`
  - `root_cause`
  - `fix_applied`
  - `prevention_steps`
  - `submitted_by` (optional)

#### Dashboard stats
- `GET /incidents/stats`
- Returns cached dashboard metrics: total incidents, open incidents, P0 count, average MTTR.

## Data Model

### MongoDB Signals
- `component_id`
- `incident_id`
- `payload`
- `timestamp`

### MySQL Incidents
- `id`
- `component_id`
- `status`
- `severity`
- `title`
- `description`
- `start_time`
- `end_time`
- `mttr_seconds`
- `signal_count`

### MySQL RCA
- `id`
- `incident_id`
- `root_cause_category`
- `root_cause`
- `fix_applied`
- `prevention_steps`
- `submitted_by`
- `submitted_at`

## Backpressure and Resilience

- `express-rate-limit` applied at `backend/middlewares/rateLimiter.js`
- Ingestion endpoint is throttled to `RATE_LIMIT_MAX` requests per `RATE_LIMIT_WINDOW_MS`
- RabbitMQ queue decouples ingestion from processing, absorbing bursts
- Worker retries failed signal processing up to 3 times before dead-lettering
- Redis debounce keys prevent duplicate incident creation within a 10 second window
- Dashboard stats are cached in Redis for faster reads

## Environment

Copy `backend/.env.example` to `backend/.env` and update values.

Example values:

```dotenv
PORT=3001
NODE_ENV=production
MONGO_URI=mongodb://mongo:27017/ims_signals
MYSQL_HOST=mysql
MYSQL_PORT=3306
MYSQL_USER=ims_user
MYSQL_PASSWORD=ims_password
MYSQL_DATABASE=ims_db
REDIS_HOST=redis
REDIS_PORT=6379
RABBITMQ_URL=amqp://ims_user:ims_password@rabbitmq:5672
DEBOUNCE_WINDOW_SECONDS=10
RATE_LIMIT_WINDOW_MS=60000
RATE_LIMIT_MAX=10000
WS_PORT=3002
```

## Setup

### Backend

1. `cd backend`
2. `npm install`
3. Copy `.env.example` to `.env`
4. Start backend server:
   - `npm start`
   - or `npm run dev`

### Worker

1. `cd backend`
2. `npm run worker`

### Frontend

1. `cd frontend`
2. `npm install`
3. `npm start`

> Note: `frontend/src/App.jsx` references `./pages/Dashboard` and `./pages/IncidentDetail`, but these page files are not present in the current repository snapshot.

## Docker / Deployment Notes

There is currently no `docker-compose.yml` in the repository, but the code is designed to work with the following services:

- `mysql`
- `mongo`
- `redis`
- `rabbitmq`
- `backend`
- `frontend`

The backend environment file already uses Docker-style hostnames such as `mongo`, `mysql`, `redis`, and `rabbitmq`.

## Frontend Status

Implemented:
- React app shell
- Layout and navigation
- WebSocket provider and toast notifications
- API client layer for incidents, signals, and health

Missing / incomplete in repository:
- `frontend/src/pages/Dashboard.jsx`
- `frontend/src/pages/IncidentDetail.jsx`

## Recommended Next Steps

1. Add frontend dashboard and incident detail pages.
2. Add `docker-compose.yml` and Dockerfiles for backend + frontend.
3. Add end-to-end tests for signal ingestion, worker processing, and RCA enforcement.
4. Implement graphs and real-time updates using websocket events.

## Notes

This README reflects the current repository implementation and feature set as found in the available backend and frontend code.
