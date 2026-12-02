# StreamSphere Production Deployment & Incident Runbook (Assessments 14 & 15)

## 1. Deployment Architecture (Assessment 14)
- **HTTPS & Edge CDN:** All HLS video segments (`*.ts`, `master.m3u8`) are served over HTTPS via CDN edge nodes using short-lived HMAC-SHA256 signed URLs.
- **Object Storage:** Raw and transcoded media renditions (1080p, 720p, 4K) are stored in redundant cloud object storage.
- **Resource Limits & Monitoring:** Docker containers enforce strict memory/CPU limits (`docker-compose.yml`), and `/health` endpoints are polled every 30s for uptime alerts.

## 2. Incident Simulation & Recovery Procedures (Assessment 15)
- **Scenario A: Video Transcoding Job Failure**
  - *Detection:* `processing_jobs` table status changes to `failed`.
  - *Mitigation:* Inspect `error_message` logs, verify input codec integrity, and trigger automated retry worker up to 3 attempts before alerting Media Operations.
- **Scenario B: High CDN / Playback API Latency**
  - *Detection:* API response time > 500ms or elevated 5xx errors on `/api/playback/authorize`.
  - *Mitigation:* Scale horizontal backend replicas, enable Redis caching for active subscription entitlements, and fail over CDN routing to secondary edge region.