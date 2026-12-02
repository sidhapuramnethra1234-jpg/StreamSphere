const request = require('supertest');
const app = require('../backend/server');

describe('StreamSphere Backend & Security Tests (Assessment 12)', () => {
    
    test('1. Get Media Catalog (Public)', async () => {
        const res = await request(app).get('/api/catalog');
        expect(res.statusCode).toEqual(200);
        expect(res.body.success).toBe(true);
        expect(Array.isArray(res.body.data)).toBe(true);
    });

    test('2. Playback Authorization Success (Active Subscriber)', async () => {
        const res = await request(app)
            .post('/api/playback/authorize')
            .send({ user_id: 2, media_id: 1, device_count: 1 });
            
        expect(res.statusCode).toEqual(200);
        expect(res.body.success).toBe(true);
        expect(res.body).toHaveProperty('playback_url');
    });

    test('3. Playback Authorization Denied (Expired Subscriber - Assessment 04 & 12)', async () => {
        const res = await request(app)
            .post('/api/playback/authorize')
            .send({ user_id: 3, media_id: 1, device_count: 1 });
            
        expect(res.statusCode).toEqual(403);
        expect(res.body.success).toBe(false);
        expect(res.body.error).toContain('Subscription is expired');
    });

    test('4. RBAC Access Control Denied (Viewer trying Admin route)', async () => {
        const res = await request(app)
            .post('/api/admin/media/upload')
            .set('x-user-id', '2') // regular viewer id
            .send({ title: 'Unauthorized Upload', file_path: '/videos/test.mp4' });
            
        expect(res.statusCode).toEqual(403);
        expect(res.body.success).toBe(false);
    });
});