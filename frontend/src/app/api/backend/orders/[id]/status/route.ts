import { NextResponse } from 'next/server';
import { decodeToken, SERVICE_URLS, buildServiceHeaders } from '@/app/lib/auth';

// PATCH /api/backend/orders/[id]/status
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
    try {
        const decoded = decodeToken(req);
        if (!decoded) {
            return NextResponse.json({ error: 'Login diperlukan' }, { status: 401 });
        }

        const { id } = await params;
        const body = await req.json();

        const response = await fetch(`${SERVICE_URLS.ORDER}/orders/${id}/status`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
                ...buildServiceHeaders(decoded)
            },
            body: JSON.stringify(body)
        });

        const data = await response.json();
        return NextResponse.json(data, { status: response.status });
    } catch (error) {
        console.error('BFF Order Status Error:', error);
        return NextResponse.json({ error: 'Internal Gateway Error' }, { status: 500 });
    }
}
