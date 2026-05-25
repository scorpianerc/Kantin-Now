import { NextResponse } from 'next/server';
import { SERVICE_URLS } from '@/app/lib/auth';

// GET /api/backend/menu/top-selling - Ambil menu terlaris (Public)
export async function GET() {
    try {
        const response = await fetch(`${SERVICE_URLS.ORDER}/menu/top-selling`, {
            cache: 'no-store' // Biarkan service backend yang menangani caching
        });
        const data = await response.json();
        return NextResponse.json(data, { status: response.status });
    } catch (error) {
        console.error('BFF Top Selling GET Error:', error);
        return NextResponse.json({ error: 'Internal Gateway Error' }, { status: 500 });
    }
}
