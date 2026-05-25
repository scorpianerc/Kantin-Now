import { NextResponse } from 'next/server';
import { decodeToken, SERVICE_URLS } from '@/app/lib/auth';

// PUT /api/backend/stands/[id]
export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
    try {
        const decoded = decodeToken(req);
        if (!decoded || decoded.role !== 'ADMIN') {
            return NextResponse.json({ error: 'Akses ditolak' }, { status: 403 });
        }

        const { id } = await params;
        const body = await req.json();

        const response = await fetch(`${SERVICE_URLS.AUTH}/stands/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
        });

        const data = await response.json();
        return NextResponse.json(data, { status: response.status });
    } catch (error) {
        console.error('BFF Stands Update Error:', error);
        return NextResponse.json({ error: 'Internal Gateway Error' }, { status: 500 });
    }
}

// DELETE /api/backend/stands/[id]
export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
    try {
        const decoded = decodeToken(req);
        if (!decoded || decoded.role !== 'ADMIN') {
            return NextResponse.json({ error: 'Akses ditolak' }, { status: 403 });
        }

        const { id } = await params;

        const response = await fetch(`${SERVICE_URLS.AUTH}/stands/${id}`, {
            method: 'DELETE'
        });

        const data = await response.json();
        return NextResponse.json(data, { status: response.status });
    } catch (error) {
        console.error('BFF Stands Delete Error:', error);
        return NextResponse.json({ error: 'Internal Gateway Error' }, { status: 500 });
    }
}
