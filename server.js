const express = require('express');
const crypto = require('crypto');
const app = express();
app.use(express.json());

// Mock databases
let mediaCatalog = [
    { id: 1, title: 'Big Buck Bunny', status: 'ready', duration: 596 },
    { id: 2, title: 'Open Source Sci-Fi Trailer', status: 'processing', duration: 120 }
];

let usersDB = [
    { id: 1, username: 'admin_user', role: 'admin', subscription_active: true },
    { id: 2, username: 'regular_viewer', role: 'viewer', subscription_active: true },
    { id: 3, username: 'expired_user', role: 'viewer', subscription_active: false }
];

// Active sessions store for Assessment 07 (Concurrent Device Limit & Heartbeat)
let activeSessions = [];

const JWT_SECRET = 'streamsphere_secure_playback_secret_key_2026';

// Middleware: RBAC Role Verification (Assessment 04)
function verifyRole(requiredRole) {
    return (req, res, next) => {
        const userId = req.headers['x-user-id'];
        const user = usersDB.find(u => u.id == userId);
        
        if (!user || user.role !== requiredRole) {
            return res.status(403).json({ success: false, error: 'Access Denied: Insufficient permissions (RBAC).' });
        }
        req.user = user;
        next();
    };
}

// 1. Catalog API
app.get('/api/catalog', (req, res) => {
    res.json({ success: true, data: mediaCatalog });
});

// 2. Protected Admin Upload API (Assessment 04)
app.post('/api/admin/media/upload', verifyRole('admin'), (req, res) => {
    const { title, description, file_path } = req.body;
    const newAsset = {
        id: mediaCatalog.length + 1,
        title,
        description: description || '',
        file_path,
        status: 'uploaded'
    };
    mediaCatalog.push(newAsset);
    res.status(201).json({ success: true, message: 'Media uploaded successfully by admin', data: newAsset });
});

// 3. Playback Authorization & Session Engine (Assessments 04 & 07)
app.post('/api/playback/authorize', (req, res) => {
    const { user_id, media_id, device_id } = req.body;
    
    const user = usersDB.find(u => u.id == user_id);
    if (!user) {
        return res.status(404).json({ success: false, error: 'User not found.' });
    }

    if (!user.subscription_active) {
        return res.status(403).json({ 
            success: false, 
            error: 'Playback Denied: Subscription is expired or inactive. Please renew.' 
        });
    }
    
    // Assessment 07: Enforce Max 3 Concurrent Devices per user
    const userSessions = activeSessions.filter(s => s.user_id == user_id && s.is_active);
    const isExistingDevice = userSessions.some(s => s.device_id === device_id);

    if (!isExistingDevice && userSessions.length >= 3) {
        return res.status(429).json({ 
            success: false, 
            error: 'Concurrent device limit reached (max 3 devices allowed). Please stop playback on another device.' 
        });
    }

    // Generate short-lived signed playback token
    const expiresAt = Date.now() + 3600 * 1000;
    const tokenData = `${user_id}:${media_id}:${expiresAt}`;
    const signature = crypto.createHmac('sha256', JWT_SECRET).update(tokenData).digest('hex');
    const signedToken = `${tokenData}:${signature}`;

    // Register or update session
    if (!isExistingDevice) {
        activeSessions.push({
            session_id: `sess_${Date.now()}`,
            user_id,
            device_id: device_id || 'default_device',
            media_id,
            is_active: true,
            last_heartbeat: Date.now(),
            progress_seconds: 0
        });
    }

    res.json({
        success: true,
        playback_url: `https://streamsphere.cdn.internal/play/${media_id}/master.m3u8?token=${signedToken}`,
        expires_in: 3600,
        message: 'Playback authorized successfully.'
    });
});

// 4. Playback Heartbeat & Progress Sync (Assessment 07)
app.post('/api/playback/heartbeat', (req, res) => {
    const { user_id, device_id, progress_seconds } = req.body;
    const session = activeSessions.find(s => s.user_id == user_id && s.device_id === device_id && s.is_active);
    
    if (!session) {
        return res.status(404).json({ success: false, error: 'Active playback session not found.' });
    }
    
    session.last_heartbeat = Date.now();
    session.progress_seconds = progress_seconds;
    res.json({ success: true, message: 'Heartbeat updated', progress_seconds });
});

// 5. Payment Checkout & Webhook Integration (Assessment 08)
app.post('/api/payments/checkout', (req, res) => {
    const { user_id, plan_name } = req.body;
    res.json({
        success: true,
        checkout_url: `https://sandbox.payments.internal/pay?user=${user_id}&plan=${plan_name}`,
        session_id: `pay_${Date.now()}`
    });
});

app.post('/api/payments/webhook', (req, res) => {
    const { event_type, user_id } = req.body;
    if (event_type === 'payment.succeeded') {
        const user = usersDB.find(u => u.id == user_id);
        if (user) {
            user.subscription_active = true;
            return res.json({ success: true, message: 'Subscription activated via webhook.' });
        }
    }
    res.status(400).json({ success: false, error: 'Unhandled webhook event or invalid user.' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`StreamSphere Backend running on port ${PORT}`);
});

module.exports = app;