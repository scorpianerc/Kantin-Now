const express = require('express');
const cors = require('cors');
const amqp = require('amqplib');
const midtransClient = require('midtrans-client');
const { PrismaClient } = require('@prisma/client');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5002;
const prisma = new PrismaClient();

app.use(cors());
app.use(express.json());

// ========================
// SWAGGER API DOCS
// ========================
const swaggerJsdoc = require('swagger-jsdoc');
const swaggerUi = require('swagger-ui-express');

const swaggerSpec = swaggerJsdoc({
    definition: {
        openapi: '3.0.0',
        info: {
            title: 'KantinNow — Payment Service API',
            version: '1.0.0',
            description: 'API untuk manajemen pembayaran Midtrans pada sistem KantinNow.',
        },
        servers: [{ url: `http://localhost:${PORT}` }],
    },
    apis: ['./server.js'],
});

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
    customCss: '.swagger-ui .topbar { display: none }',
    customSiteTitle: 'KantinNow Payment API Docs'
}));

// Initialize Midtrans Snap Client
const snap = new midtransClient.Snap({
    isProduction: process.env.MIDTRANS_IS_PRODUCTION === 'true',
    serverKey: process.env.MIDTRANS_SERVER_KEY,
    clientKey: process.env.MIDTRANS_CLIENT_KEY
});

// RabbitMQ Connection Setup
let channel = null;
async function connectRabbitMQ() {
    try {
        const connection = await amqp.connect(process.env.RABBITMQ_URL || 'amqp://guest:guest@localhost:5672');
        channel = await connection.createChannel();
        await channel.assertQueue('PAYMENT_SUCCESS');
        console.log('Payment Service connected to RabbitMQ');
    } catch (error) {
        console.error('RabbitMQ Connection failed:', error);
    }
}
connectRabbitMQ();

// Endpoint: Dihubungi oleh Order Service untuk mendapatkan Snap Token
/**
 * @swagger
 * /payments/create:
 *   post:
 *     summary: Buat transaksi pembayaran baru (Snap Token Midtrans)
 *     tags: [Payment]
 *     description: Endpoint ini dipanggil oleh Order Service / BFF untuk membuat transaksi di Midtrans dan mendapatkan Snap Token.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [orderId, totalAmount, customerName]
 *             properties:
 *               orderId:
 *                 type: string
 *                 description: ID pesanan dari Order Service
 *                 example: "uuid-order-id"
 *               totalAmount:
 *                 type: integer
 *                 description: Total harga yang harus dibayar
 *                 example: 30000
 *               customerName:
 *                 type: string
 *                 description: Nama pembeli
 *                 example: "Budi Santoso"
 *     responses:
 *       200:
 *         description: Snap Token berhasil dibuat
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 snapToken:
 *                   type: string
 *                   description: Token untuk membuka halaman pembayaran Midtrans
 *                   example: "66e4fa55-fdac-4ef9-91b5-733b97d1b862"
 *       500:
 *         description: Gagal membuat transaksi pembayaran
 */
app.post('/payments/create', async (req, res) => {
    try {
        const { orderId, totalAmount, customerName } = req.body;

        // Periksa apakah payment sudah ada untuk orderId ini
        const existingPayment = await prisma.payment.findUnique({
            where: { orderId: orderId }
        });

        if (existingPayment) {
            if (existingPayment.status === 'SUCCESS') {
                return res.status(400).json({ error: 'Order already paid' });
            }
            // Kembalikan snapToken yang sudah ada jika masih PENDING dan valid
            if (existingPayment.snapToken) {
                return res.status(200).json({ snapToken: existingPayment.snapToken });
            }
        }
        
        // Buat parameter transaksi untuk Midtrans (max 50 karakter)
        const midtransOrderId = `O-${orderId.substring(0, 18)}-${Date.now()}`;
        const parameter = {
            transaction_details: {
                order_id: midtransOrderId,
                gross_amount: totalAmount
            },
            customer_details: {
                first_name: customerName
            }
        };

        // Dapatkan token dari Midtrans
        const transaction = await snap.createTransaction(parameter);
        const snapToken = transaction.token;

        if (existingPayment) {
            // Update jika payment sudah ada tapi tidak punya snapToken atau perlu di-regenerate
            await prisma.payment.update({
                where: { orderId: orderId },
                data: {
                    midtransOrderId: midtransOrderId,
                    snapToken: snapToken,
                    status: 'PENDING',
                    amount: totalAmount
                }
            });
        } else {
            // Simpan payment baru ke database
            await prisma.payment.create({
                data: {
                    orderId: orderId,
                    midtransOrderId: midtransOrderId,
                    amount: totalAmount,
                    snapToken: snapToken,
                    status: 'PENDING'
                }
            });
        }

        res.status(200).json({ snapToken });
    } catch (error) {
        console.error('Midtrans Snap Error:', error);
        res.status(500).json({ error: 'Failed to create payment transaction' });
    }
});

// Endpoint: Sinkronisasi status pembayaran dengan Midtrans (untuk localhost/pengujian tanpa ngrok)
/**
 * @swagger
 * /payments/sync:
 *   post:
 *     summary: Sinkronisasi status pembayaran dengan Midtrans
 *     tags: [Payment]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               orderId:
 *                 type: string
 *     responses:
 *       200:
 *         description: Status sinkronisasi berhasil didapatkan
 */
app.post('/payments/sync', async (req, res) => {
    const { orderId } = req.body;
    if (!orderId) {
        return res.status(400).json({ error: 'orderId is required' });
    }

    try {
        const payment = await prisma.payment.findUnique({
            where: { orderId: orderId }
        });

        if (!payment) {
            return res.status(404).json({ error: 'Payment record not found' });
        }

        if (payment.status === 'SUCCESS') {
            return res.status(200).json({ status: 'SUCCESS', message: 'Payment is already marked as SUCCESS' });
        }

        // Ambil status terbaru dari Midtrans API secara langsung (server-to-server)
        console.log(`Syncing payment status with Midtrans for Order: ${orderId}, Midtrans Order: ${payment.midtransOrderId}`);
        const statusResponse = await snap.transaction.status(payment.midtransOrderId);
        const transactionStatus = statusResponse.transaction_status;
        const fraudStatus = statusResponse.fraud_status;

        let finalStatus = 'PENDING';
        if (transactionStatus === 'capture') {
            if (fraudStatus === 'challenge') {
                finalStatus = 'CHALLENGE';
            } else if (fraudStatus === 'accept') {
                finalStatus = 'SUCCESS';
            }
        } else if (transactionStatus === 'settlement') {
            finalStatus = 'SUCCESS';
        } else if (transactionStatus === 'cancel' || transactionStatus === 'deny' || transactionStatus === 'expire') {
            finalStatus = 'FAILED';
        }

        console.log(`Midtrans status for ${payment.midtransOrderId}: ${transactionStatus}. Mapping to: ${finalStatus}`);

        if (finalStatus !== payment.status) {
            await prisma.payment.update({
                where: { orderId: orderId },
                data: { status: finalStatus }
            });

            // Update status pesanan langsung di DB sebagai fallback jika RabbitMQ terganggu
            if (finalStatus === 'SUCCESS') {
                await prisma.order.update({
                    where: { id: orderId },
                    data: { status: 'PAID' }
                });
                console.log(`Directly updated Order ${orderId} status to PAID in DB during sync`);
            }

            if (finalStatus === 'SUCCESS' && channel) {
                const eventPayload = JSON.stringify({ orderId: payment.orderId, status: finalStatus });
                channel.sendToQueue('PAYMENT_SUCCESS', Buffer.from(eventPayload));
                console.log('Published PAYMENT_SUCCESS event after manual sync for Order:', payment.orderId);
            }
        } else if (finalStatus === 'SUCCESS') {
            // Jika status pembayaran sudah SUCCESS di payment table, tapi mungkin order table belum terupdate (misal karena RabbitMQ down di awal)
            const orderRecord = await prisma.order.findUnique({ where: { id: orderId } });
            if (orderRecord && orderRecord.status !== 'PAID') {
                await prisma.order.update({
                    where: { id: orderId },
                    data: { status: 'PAID' }
                });
                console.log(`Directly fixed/updated Order ${orderId} status to PAID in DB during sync`);
            }
        }

        res.status(200).json({ status: finalStatus, transactionStatus });
    } catch (error) {
        // Jika belum melakukan transaksi di Midtrans (atau snap token belum di-generate secara nyata), 
        // status() akan error. Kita tangani dengan aman.
        console.error('Failed to sync payment status with Midtrans:', error.message);
        res.status(200).json({ status: 'PENDING', message: 'No active transaction found on Midtrans yet.' });
    }
});


// Endpoint: Webhook Notification dari Midtrans
/**
 * @swagger
 * /payments/midtrans-notification:
 *   post:
 *     summary: Webhook notifikasi dari Midtrans
 *     tags: [Payment]
 *     description: Endpoint ini dipanggil otomatis oleh Midtrans saat status pembayaran berubah. Tidak perlu dites manual.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               transaction_status:
 *                 type: string
 *                 example: "settlement"
 *               order_id:
 *                 type: string
 *                 example: "ORDER-uuid-1716600000000"
 *               fraud_status:
 *                 type: string
 *                 example: "accept"
 *               gross_amount:
 *                 type: string
 *                 example: "30000.00"
 *               payment_type:
 *                 type: string
 *                 example: "gopay"
 *     responses:
 *       200:
 *         description: Notifikasi berhasil diproses
 *       500:
 *         description: Gagal memproses notifikasi
 */
app.post('/payments/midtrans-notification', async (req, res) => {
    try {
        const statusResponse = await snap.transaction.notification(req.body);
        const orderId = statusResponse.order_id;
        const transactionStatus = statusResponse.transaction_status;
        const fraudStatus = statusResponse.fraud_status;

        let finalStatus = 'PENDING';
        
        // Logika verifikasi status Midtrans
        if (transactionStatus == 'capture') {
            if (fraudStatus == 'challenge') {
                finalStatus = 'CHALLENGE';
            } else if (fraudStatus == 'accept') {
                finalStatus = 'SUCCESS';
            }
        } else if (transactionStatus == 'settlement') {
            finalStatus = 'SUCCESS';
        } else if (transactionStatus == 'cancel' || transactionStatus == 'deny' || transactionStatus == 'expire') {
            finalStatus = 'FAILED';
        } else if (transactionStatus == 'pending') {
            finalStatus = 'PENDING';
        }

        console.log(`Payment notification received. Order: ${orderId}, Status: ${finalStatus}`);

        // Update database payment
        const payment = await prisma.payment.update({
            where: { midtransOrderId: orderId },
            data: { status: finalStatus }
        });

        // Update status pesanan langsung di DB sebagai fallback jika RabbitMQ terganggu
        if (finalStatus === 'SUCCESS') {
            await prisma.order.update({
                where: { id: payment.orderId },
                data: { status: 'PAID' }
            });
            console.log(`Directly updated Order ${payment.orderId} status to PAID in DB via Webhook`);
        }

        // Jika berhasil, kirim event ke RabbitMQ agar Order Service tahu
        if (finalStatus === 'SUCCESS' && channel) {
            const eventPayload = JSON.stringify({ orderId: payment.orderId, status: finalStatus });
            channel.sendToQueue('PAYMENT_SUCCESS', Buffer.from(eventPayload));
            console.log('Published PAYMENT_SUCCESS event for Order:', payment.orderId);
        }

        res.status(200).json({ status: 'OK' });
    } catch (error) {
        console.error('Webhook Error:', error);
        res.status(500).json({ error: 'Failed to process notification' });
    }
});

// Health Check
app.get('/health', (req, res) => {
    res.status(200).json({ status: 'OK', service: 'Payment Service', docs: `/api-docs` });
});

app.listen(PORT, () => {
    console.log(`Payment Service running on port ${PORT}`);
    console.log(`Swagger docs: http://localhost:${PORT}/api-docs`);
});
