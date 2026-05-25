import { NextResponse } from 'next/server';
import { decodeToken, SERVICE_URLS, buildServiceHeaders } from '@/app/lib/auth';

// GET /api/backend/menu - Ambil semua menu (Public)
export async function GET() {
    try {
        const response = await fetch(`${SERVICE_URLS.ORDER}/menu`);
        const data = await response.json();
        return NextResponse.json(data, { status: response.status });
    } catch (error) {
        console.error('BFF Menu GET Error:', error);
        return NextResponse.json({ error: 'Internal Gateway Error' }, { status: 500 });
    }
}

// POST /api/backend/menu - Tambah menu (Penjual only)
export async function POST(req: Request) {
    try {
        const decoded = decodeToken(req);
        if (!decoded) {
            return NextResponse.json({ error: 'Login diperlukan' }, { status: 401 });
        }
        if (decoded.role !== 'PENJUAL') {
            return NextResponse.json({ error: 'Akses ditolak' }, { status: 403 });
        }

        const body = await req.json();
        const response = await fetch(`${SERVICE_URLS.ORDER}/menu`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                ...buildServiceHeaders(decoded)
            },
            body: JSON.stringify(body)
        });

        const data = await response.json();
        return NextResponse.json(data, { status: response.status });
    } catch (error) {
        console.error('BFF Menu POST Error:', error);
        return NextResponse.json({ error: 'Internal Gateway Error' }, { status: 500 });
    }
}
