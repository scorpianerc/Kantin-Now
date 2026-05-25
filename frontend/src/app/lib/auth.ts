import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'kantinnow-secret-key-2026';

export interface DecodedToken {
    userId: string;
    email: string;
    role: 'ADMIN' | 'PENJUAL' | 'USER';
    name: string;
    iat: number;
    exp: number;
}

/**
 * Decode dan verifikasi JWT token dari cookie request.
 * Digunakan oleh semua BFF API routes.
 */
export function decodeToken(req: Request): DecodedToken | null {
    const cookieHeader = req.headers.get('cookie') || '';
    const match = cookieHeader.match(/token=([^;]+)/);
    if (!match) return null;

    try {
        return jwt.verify(match[1], JWT_SECRET) as DecodedToken;
    } catch {
        return null;
    }
}

/** URL konfigurasi service backend */
export const SERVICE_URLS = {
    AUTH: process.env.AUTH_SERVICE_URL || 'http://localhost:5003',
    ORDER: process.env.ORDER_SERVICE_URL || 'http://localhost:5001',
    NOTIFICATION: process.env.NOTIFICATION_SERVICE_URL || 'http://localhost:5004',
    PAYMENT: process.env.PAYMENT_SERVICE_URL || 'http://localhost:5002',
} as const;

/**
 * Build headers standar untuk forward request ke backend services.
 */
export function buildServiceHeaders(decoded: DecodedToken): Record<string, string> {
    return {
        'X-User-Id': decoded.userId,
        'X-User-Role': decoded.role,
        'X-User-Name': decoded.name,
    };
}
