/**
 * Middleware: Extract data user dari header yang dikirim oleh BFF.
 * Menyimpan info user di req.user.
 */
function userContext(req, res, next) {
    req.user = {
        userId: req.headers['x-user-id'],
        role: req.headers['x-user-role'],
        name: req.headers['x-user-name']
    };
    next();
}

/**
 * Middleware: Memastikan user sudah terautentikasi (userId ada).
 */
function requireAuth(req, res, next) {
    if (!req.user || !req.user.userId) {
        return res.status(401).json({ error: 'Anda harus login' });
    }
    next();
}

/**
 * Middleware factory: Memeriksa role user.
 */
function requireRole(...roles) {
    return (req, res, next) => {
        if (!req.user || !roles.includes(req.user.role)) {
            return res.status(403).json({ error: `Akses ditolak. Hanya ${roles.join(', ')}.` });
        }
        next();
    };
}

module.exports = { userContext, requireAuth, requireRole };
