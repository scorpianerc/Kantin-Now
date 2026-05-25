import { NextResponse } from 'next/server';
import { decodeToken, SERVICE_URLS, buildServiceHeaders } from '@/app/lib/auth';

// GET /api/backend/menu/my - Menu milik penjual yang sedang login
export async function GET(req: Request) {
    try {
        const decoded = decodeToken(req);
        if (!decoded || decoded.role !== 'PENJUAL') {
            return NextResponse.json({ error: 'Akses ditolak' }, { status: 403 });
        }

        const response = await fetch(`${SERVICE_URLS.ORDER}/menu/my`, {
            headers: buildServiceHeaders(decoded)
        });

        const data = await response.json();
        return NextResponse.json(data, { status: response.status });
    } catch (error) {
        console.error('BFF Menu My Error:', error);
        return NextResponse.json({ error: 'Internal Gateway Error' }, { status: 500 });
    }
}
