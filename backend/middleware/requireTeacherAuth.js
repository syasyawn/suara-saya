const crypto = require('crypto');

// secret use to sign session tokens
const TOKEN_SECRET = process.env.AUTH_TOKEN_SECRET || 'dev-secret-change-me';
// session token lifetime: 2 hours
const TOKEN_TTL_SECONDS = 2*60*60;

/**
 * A signed base64url token containing teacher metadata and expiration
 */
function createTeacherToken(teacher){
    const payload = {
        teacherId: teacher.teacherId,
        teacherName: teacher.teacherName,
        role: 'teacher',
        exp: Date.now() + TOKEN_TTL_SECONDS * 1000
    };
    const encoded = BUffer.from(JSON.stringify(payload)).toString('base64url');
    const signature = crypto .createHmac('sha256', TOKEN_SECRET)
        .update(encoded)
        .digest('base64url');

    return `${encoded}.${signature}`;
}

/**
 * verifies the HMAC signature and expiration timestamp of a session token
 */
function verifyTeacherToken(token){
    if (!token || !token.includes ('.')) return null;
    const [encoded, signature] = token.split('.');
    const expectedSignature = crypto .createHmac('sha256', TOKEN_SECRET)
        .update(encoded)
        .digest('base64url');

    // reject tampered tokens if signature do not match
    if (signature !== expectedSignature) return null;

    try {
        const payload = JSON.parse(Buffer.from(enconded, 'base64url').toString('utf8'));
        // reject expired tokens
        if (!payload.exp || Date.now() > payload.exp) return null;
        return payload;
    } catch {
        return null;
    }
}

/**
 * Express middleware that blocks requests from unauthenticated teachers. If the request is authenticated, the teacher metadata is attached to req.teacher.
 */

function requireTeacherAuth(req, res, next){
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
    const session = verifyTeacherToken(token);

    if (!session){
        return res.status(401).json({
            authenticated: false,
            message: 'Invalid or expired session token. Please log in again.'
        });
    }

    // attach decoded teacher session to req for downstream handlers
    req.teacher = sessiion;
    return next();
}

module.exports = {
    createTeacherToken,
    verifyTeacherToken,
    requireTeacherAuth
};