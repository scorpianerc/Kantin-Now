import { NextResponse } from 'next/server';

// POST /api/backend/auth/logout
export async function POST() {
    const res = NextResponse.json({ message: 'Logout berhasil' }, { status: 200 });
    res.cookies.set('token', '', {
        httpOnly: true,
        secure: false,
        sameSite: 'lax',
        maxAge: 0,
        path: '/'
    });
    return res;
}
