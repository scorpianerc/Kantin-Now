import { NextResponse } from 'next/server';
import { decodeToken, SERVICE_URLS } from '@/app/lib/auth';

// POST /api/backend/auth/register
export async function POST(req: Request) {
    try {
        const body = await req.json();

        const response = await fetch(`${SERVICE_URLS.AUTH}/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
        });

        const data = await response.json();
        return NextResponse.json(data, { status: response.status });
    } catch (error) {
        console.error('BFF Register Error:', error);
        return NextResponse.json({ error: 'Internal Gateway Error' }, { status: 500 });
    }
}
