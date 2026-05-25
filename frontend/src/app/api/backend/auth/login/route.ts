import { NextResponse } from 'next/server';
import { decodeToken, SERVICE_URLS, buildServiceHeaders } from '@/app/lib/auth';

// POST /api/backend/auth/login
export async function POST(req: Request) {
    try {
        const body = await req.json();

        const response = await fetch(`${SERVICE_URLS.AUTH}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
        });

        const data = await response.json();

        if (response.ok && data.token) {
            // Set token di cookie HTTP-Only agar aman
            const res = NextResponse.json(data, { status: 200 });
            res.cookies.set('token', data.token, {
                httpOnly: true,
                secure: false, // set true di production
                sameSite: 'lax',
                maxAge: 60 * 60 * 24, // 24 jam
                path: '/'
            });
            return res;
        }

        return NextResponse.json(data, { status: response.status });
    } catch (error) {
        console.error('BFF Login Error:', error);
        return NextResponse.json({ error: 'Internal Gateway Error' }, { status: 500 });
    }
}
