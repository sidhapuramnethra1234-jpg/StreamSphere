# StreamSphere Architecture & System Design Documentation (Assessment 13)

## 1. System Overview
StreamSphere is a scalable, multi-service OTT streaming platform designed with modular microservices to handle high-concurrency video delivery, secure playback authorization, and personalized recommendations.

## 2. Architecture Components
* **Frontend (Next.js):** Provides user discovery, catalog browsing, and seamless video playback integration.
* **Backend API (Node.js/Express):** Handles REST endpoints, catalog management, media upload orchestration, and security/RBAC middleware.
* **Database (PostgreSQL):** Relational storage adhering to strict normalization for users, content, assets, processing jobs, subscriptions, entitlements, devices, playback sessions, and watch history (`database/schema.sql`).
* **Analytics Service (Python FastAPI):** Dedicated service for watch progress analytics and personalized recommendation ranking with built-in safe fallbacks (`analytics_service/main.py`).

## 3. Security & Access Control (Assessment 04)
* **RBAC:** Strict role-based validation (`viewer`, `content_editor`, `admin`) via custom middleware (`verifyRole`).
* **Subscription Entitlement & Signed Tokens:** Expired users are blocked at the authorization gateway (`/api/playback/authorize`). Valid playback requests generate short-lived cryptographic HMAC-SHA256 signed tokens to prevent URL sharing and unauthorized CDN streaming.