import { NextResponse } from 'next/server';
import { decodeToken, SERVICE_URLS, buildServiceHeaders } from '@/app/lib/auth';

// POST /api/backend/orders - Buat pesanan dan buat token pembayaran
export async function POST(req: Request) {
    try {
        const decoded = decodeToken(req);
        if (!decoded) {
            return NextResponse.json({ error: 'Login diperlukan' }, { status: 401 });
        }

        const body = await req.json();
        const response = await fetch(`${SERVICE_URLS.ORDER}/orders`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                ...buildServiceHeaders(decoded)
            },
            body: JSON.stringify(body)
        });

        const data = await response.json();
        
        if (response.ok && data.order) {
            // Hubungi Payment Service untuk membuat transaksi baru dan mendapatkan Snap Token
            try {
                const paymentResponse = await fetch(`${SERVICE_URLS.PAYMENT}/payments/create`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        orderId: data.order.id,
                        totalAmount: data.order.totalAmount,
                        customerName: decoded.name || 'Pelanggan'
                    })
                });

                if (paymentResponse.ok) {
                    const paymentData = await paymentResponse.json();
                    data.snapToken = paymentData.snapToken;
                } else {
                    console.error('BFF auto-payment create response not OK:', await paymentResponse.text());
                }
            } catch (err) {
                console.error('Failed to auto-create payment in BFF:', err);
                // Kita tidak memblokir keberhasilan pembuatan pesanan jika payment service gagal
            }
        }

        return NextResponse.json(data, { status: response.status });
    } catch (error) {
        console.error('BFF Orders POST Error:', error);
        return NextResponse.json({ error: 'Internal Gateway Error' }, { status: 500 });
    }
}

// GET /api/backend/orders - Lihat pesanan user dengan sinkronisasi status otomatis
export async function GET(req: Request) {
    try {
        const decoded = decodeToken(req);
        if (!decoded) {
            return NextResponse.json({ error: 'Login diperlukan' }, { status: 401 });
        }

        let endpoint = '/orders/my';
        if (decoded.role === 'PENJUAL') endpoint = '/orders/seller';
        if (decoded.role === 'ADMIN') endpoint = '/orders/all';

        const response = await fetch(`${SERVICE_URLS.ORDER}${endpoint}`, {
            headers: buildServiceHeaders(decoded)
        });

        const data = await response.json();

        // Sinkronisasi otomatis status pembayaran dengan Midtrans secara background jika statusnya masih PENDING
        if (response.ok && data.orders && data.orders.length > 0 && decoded.role === 'USER') {
            const pendingOrders = data.orders.filter((o: any) => o.status === 'PENDING');
            if (pendingOrders.length > 0) {
                // Jalankan sinkronisasi secara paralel
                await Promise.all(
                    pendingOrders.map(async (order: any) => {
                        try {
                            await fetch(`${SERVICE_URLS.PAYMENT}/payments/sync`, {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ orderId: order.id })
                            });
                        } catch (err) {
                            console.error(`Failed to auto-sync payment for order ${order.id}:`, err);
                        }
                    })
                );

                // Ambil ulang data pesanan yang sudah terupdate dari Order Service
                const refreshedResponse = await fetch(`${SERVICE_URLS.ORDER}${endpoint}`, {
                    headers: buildServiceHeaders(decoded)
                });
                if (refreshedResponse.ok) {
                    const refreshedData = await refreshedResponse.json();
                    return NextResponse.json(refreshedData, { status: 200 });
                }
            }
        }

        return NextResponse.json(data, { status: response.status });
    } catch (error) {
        console.error('BFF Orders GET Error:', error);
        return NextResponse.json({ error: 'Internal Gateway Error' }, { status: 500 });
    }
}

