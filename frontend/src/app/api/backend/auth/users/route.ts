import { NextResponse } from 'next/server';
import { decodeToken, SERVICE_URLS } from '@/app/lib/auth';

// GET /api/backend/auth/users - Admin: lihat semua user
export async function GET(req: Request) {
    try {
        const decoded = decodeToken(req);
        if (!decoded || decoded.role !== 'ADMIN') {
            return NextResponse.json({ error: 'Akses ditolak' }, { status: 403 });
        }

        const cookieHeader = req.headers.get('cookie') || '';
        const match = cookieHeader.match(/token=([^;]+)/);

        const response = await fetch(`${SERVICE_URLS.AUTH}/auth/users`, {
            headers: { 'Authorization': `Bearer ${match![1]}` }
        });

        const data = await response.json();
        return NextResponse.json(data, { status: response.status });
    } catch (error) {
        console.error('BFF Users Error:', error);
        return NextResponse.json({ error: 'Internal Gateway Error' }, { status: 500 });
    }
}
