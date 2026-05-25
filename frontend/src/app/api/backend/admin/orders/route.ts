import { NextResponse } from 'next/server';
import { decodeToken, SERVICE_URLS } from '@/app/lib/auth';

// GET /api/backend/admin/orders
export async function GET(req: Request) {
    try {
        const decoded = decodeToken(req);
        if (!decoded || decoded.role !== 'ADMIN') {
            return NextResponse.json({ error: 'Akses ditolak' }, { status: 403 });
        }

        const cookieHeader = req.headers.get('cookie') || '';
        const match = cookieHeader.match(/token=([^;]+)/);

        const response = await fetch(`${SERVICE_URLS.ORDER}/orders/all`, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                'X-User-Id': decoded.userId,
                'X-User-Role': decoded.role,
                'X-User-Name': decoded.name,
                'Authorization': `Bearer ${match![1]}`
            }
        });

        const data = await response.json();
        return NextResponse.json(data, { status: response.status });
    } catch (error) {
        console.error('BFF Admin Orders GET Error:', error);
        return NextResponse.json({ error: 'Internal Gateway Error' }, { status: 500 });
    }
}
