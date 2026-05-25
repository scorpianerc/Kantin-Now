import { NextResponse } from 'next/server';
import { decodeToken, SERVICE_URLS } from '@/app/lib/auth';

// PUT /api/backend/auth/profile/update
export async function PUT(req: Request) {
    try {
        const decoded = decodeToken(req);
        if (!decoded) {
            return NextResponse.json({ error: 'Login diperlukan' }, { status: 401 });
        }

        const cookieHeader = req.headers.get('cookie') || '';
        const match = cookieHeader.match(/token=([^;]+)/);

        const body = await req.json();
        const response = await fetch(`${SERVICE_URLS.AUTH}/auth/users/profile`, {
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
        console.error('BFF Profile Update Error:', error);
        return NextResponse.json({ error: 'Internal Gateway Error' }, { status: 500 });
    }
}
