import { NextResponse } from 'next/server';
import { decodeToken, SERVICE_URLS, buildServiceHeaders } from '@/app/lib/auth';

// POST /api/backend/orders/[id]/payment - Mengambil atau membuat Snap Token untuk pesanan tertunda
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
    try {
        const decoded = decodeToken(req);
        if (!decoded) {
            return NextResponse.json({ error: 'Login diperlukan' }, { status: 401 });
        }

        const { id } = await params;

        // Ambil data pesanan user dari order service untuk memverifikasi kepemilikan
        const response = await fetch(`${SERVICE_URLS.ORDER}/orders/my`, {
            headers: buildServiceHeaders(decoded)
        });

        if (!response.ok) {
            return NextResponse.json({ error: 'Gagal mengambil data pesanan' }, { status: response.status });
        }

        const data = await response.json();
        const orders = data.orders || [];
        const order = orders.find((o: any) => o.id === id);

        if (!order) {
            return NextResponse.json({ error: 'Pesanan tidak ditemukan' }, { status: 404 });
        }

        if (order.status !== 'PENDING') {
            return NextResponse.json({ error: 'Pesanan tidak dapat dibayar karena berstatus ' + order.status }, { status: 400 });
        }

        // Jika data pembayaran dan snapToken sudah ada, gunakan yang sudah ada
        if (order.payment && order.payment.snapToken) {
            return NextResponse.json({ snapToken: order.payment.snapToken });
        }

        // Jika belum ada payment record atau token, hubungi Payment Service untuk membuatnya
        const paymentResponse = await fetch(`${SERVICE_URLS.PAYMENT}/payments/create`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                orderId: order.id,
                totalAmount: order.totalAmount,
                customerName: decoded.name || 'Pelanggan'
            })
        });

        if (!paymentResponse.ok) {
            const errData = await paymentResponse.json();
            return NextResponse.json({ error: errData.error || 'Gagal membuat transaksi pembayaran' }, { status: paymentResponse.status });
        }

        const paymentData = await paymentResponse.json();
        return NextResponse.json({ snapToken: paymentData.snapToken });
    } catch (error) {
        console.error('BFF Payment Token POST Error:', error);
        return NextResponse.json({ error: 'Internal Gateway Error' }, { status: 500 });
    }
}
