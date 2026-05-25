import { NextResponse } from 'next/server';
import { decodeToken, SERVICE_URLS } from '@/app/lib/auth';

// PUT /api/backend/admin/users/[id]/stand
export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
    try {
        const decoded = decodeToken(req);
        if (!decoded || decoded.role !== 'ADMIN') {
            return NextResponse.json({ error: 'Akses ditolak' }, { status: 403 });
        }

        const { id } = await params;
        const body = await req.json();
        const cookieHeader = req.headers.get('cookie') || '';
        const match = cookieHeader.match(/token=([^;]+)/);

        const response = await fetch(`${SERVICE_URLS.AUTH}/auth/users/${id}/stand`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${match![1]}`
            },
            body: JSON.stringify(body)
        });

        const data = await response.json();
        return NextResponse.json(data, { status: response.status });
    } catch (error) {
        console.error('BFF Admin Stand PUT Error:', error);
        return NextResponse.json({ error: 'Internal Gateway Error' }, { status: 500 });
    }
}
