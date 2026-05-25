const jwt = require('jsonwebtoken');
const JWT_SECRET = process.env.JWT_SECRET || 'kantinnow-secret-key-2026';

/**
 * Middleware: Verifikasi JWT token dari header Authorization.
 * Menyimpan decoded token di req.user jika valid.
 */
function authenticateToken(req, res, next) {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'Token tidak ditemukan' });
    }

    const token = authHeader.split(' ')[1];
    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        req.user = decoded;
        next();
    } catch (error) {
        if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
            return res.status(401).json({ error: 'Token tidak valid atau sudah kedaluwarsa' });
        }
        return res.status(500).json({ error: 'Gagal memverifikasi token' });
    }
}

/**
 * Middleware factory: Memeriksa apakah user memiliki salah satu role yang diizinkan.
 * Harus dipanggil setelah authenticateToken.
 * @param  {...string} roles - Daftar role yang diizinkan (misal: 'ADMIN', 'PENJUAL')
 */
function requireRole(...roles) {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({ error: 'Autentikasi diperlukan' });
        }
        if (!roles.includes(req.user.role)) {
            return res.status(403).json({ error: `Akses ditolak. Hanya ${roles.join(', ')}.` });
        }
        next();
    };
}

module.exports = { authenticateToken, requireRole, JWT_SECRET };
