import { NextResponse } from 'next/server';
import { decodeToken, SERVICE_URLS, buildServiceHeaders } from '@/app/lib/auth';

// PUT /api/backend/menu/[id] - Update menu
export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
    try {
        const decoded = decodeToken(req);
        if (!decoded || decoded.role !== 'PENJUAL') {
            return NextResponse.json({ error: 'Akses ditolak' }, { status: 403 });
        }

        const { id } = await params;
        const body = await req.json();

        const response = await fetch(`${SERVICE_URLS.ORDER}/menu/${id}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                ...buildServiceHeaders(decoded)
            },
            body: JSON.stringify(body)
        });

        const data = await response.json();
        return NextResponse.json(data, { status: response.status });
    } catch (error) {
        console.error('BFF Menu Update Error:', error);
        return NextResponse.json({ error: 'Internal Gateway Error' }, { status: 500 });
    }
}

// DELETE /api/backend/menu/[id] - Hapus menu
export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
    try {
        const decoded = decodeToken(req);
        if (!decoded || decoded.role !== 'PENJUAL') {
            return NextResponse.json({ error: 'Akses ditolak' }, { status: 403 });
        }

        const { id } = await params;

        const response = await fetch(`${SERVICE_URLS.ORDER}/menu/${id}`, {
            method: 'DELETE',
            headers: buildServiceHeaders(decoded)
        });

        const data = await response.json();
        return NextResponse.json(data, { status: response.status });
    } catch (error) {
        console.error('BFF Menu Delete Error:', error);
        return NextResponse.json({ error: 'Internal Gateway Error' }, { status: 500 });
    }
}
