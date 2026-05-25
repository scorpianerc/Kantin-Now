const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { requireAuth, requireRole } = require('../middleware/userContext');

const router = express.Router();
const prisma = new PrismaClient();

let rabbitChannel = null;
function setChannel(ch) { rabbitChannel = ch; }

// ========================================
// ORDER ENDPOINTS
// ========================================

// POST: Buat pesanan baru (User/Pembeli)
/**
 * @swagger
 * /orders:
 *   post:
 *     summary: Buat pesanan baru (User/Pembeli)
 *     tags: [Order]
 *     parameters:
 *       - $ref: '#/components/parameters/UserIdHeader'
 *       - $ref: '#/components/parameters/UserRoleHeader'
 *       - $ref: '#/components/parameters/UserNameHeader'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [sellerId, items]
 *             properties:
 *               sellerId:
 *                 type: string
 *                 description: ID penjual tujuan pesanan
 *                 example: "uuid-seller-id"
 *               items:
 *                 type: array
 *                 items:
 *                   type: object
 *                   required: [menuId, quantity]
 *                   properties:
 *                     menuId:
 *                       type: string
 *                       example: "uuid-menu-id"
 *                     quantity:
 *                       type: integer
 *                       example: 2
 *     responses:
 *       201:
 *         description: Pesanan berhasil dibuat
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 order:
 *                   $ref: '#/components/schemas/OrderDetail'
 *       400:
 *         description: Data pesanan tidak lengkap atau menu tidak tersedia
 *       401:
 *         description: Anda harus login
 *       500:
 *         description: Gagal membuat pesanan
 */
router.post('/', requireAuth, async (req, res) => {
    try {
        const { sellerId, items } = req.body;

        if (!sellerId || !items || items.length === 0) {
            return res.status(400).json({ error: 'Penjual dan item pesanan wajib diisi' });
        }

        // Ambil data menu dari database untuk menghitung harga
        const menuIds = items.map(item => item.menuId);
        const menus = await prisma.menu.findMany({
            where: { id: { in: menuIds }, isAvailable: true }
        });

        if (menus.length !== menuIds.length) {
            return res.status(400).json({ error: 'Beberapa menu tidak tersedia' });
        }

        // Hitung total harga
        let totalAmount = 0;
        const orderItems = items.map(item => {
            const menu = menus.find(m => m.id === item.menuId);
            const itemTotal = menu.price * item.quantity;
            totalAmount += itemTotal;
            return { menuId: item.menuId, quantity: item.quantity, price: menu.price };
        });

        // Buat order beserta items dalam satu transaksi
        const order = await prisma.order.create({
            data: {
                buyerId: req.user.userId,
                sellerId: sellerId,
                totalAmount: totalAmount,
                items: { create: orderItems }
            },
            include: {
                items: { include: { menu: true } },
                seller: { select: { id: true, name: true } }
            }
        });

        // Publish event ke RabbitMQ untuk Notification Service
        if (rabbitChannel) {
            try {
                const event = JSON.stringify({
                    type: 'NEW_ORDER',
                    orderId: order.id,
                    sellerId: order.sellerId,
                    buyerId: req.user.userId,
                    buyerName: req.user.name,
                    totalAmount: order.totalAmount,
                    itemCount: order.items.length,
                    timestamp: new Date().toISOString()
                });
                rabbitChannel.sendToQueue('ORDER_NOTIFICATIONS', Buffer.from(event));
                console.log('Published NEW_ORDER event for Order:', order.id);
            } catch (err) {
                console.error('Failed to publish NEW_ORDER event:', err);
            }
        }

        res.status(201).json({ message: 'Pesanan berhasil dibuat', order });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Gagal membuat pesanan' });
    }
});

// GET: Lihat pesanan saya (User/Pembeli)
/**
 * @swagger
 * /orders/my:
 *   get:
 *     summary: Lihat pesanan saya (User/Pembeli)
 *     tags: [Order]
 *     parameters:
 *       - $ref: '#/components/parameters/UserIdHeader'
 *       - $ref: '#/components/parameters/UserRoleHeader'
 *       - $ref: '#/components/parameters/UserNameHeader'
 *     responses:
 *       200:
 *         description: Daftar pesanan pembeli
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 orders:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/OrderDetail'
 *       401:
 *         description: Anda harus login
 *       500:
 *         description: Gagal mengambil pesanan
 */
router.get('/my', requireAuth, async (req, res) => {
    try {
        const orders = await prisma.order.findMany({
            where: { buyerId: req.user.userId },
            include: {
                items: { include: { menu: true } },
                seller: { select: { id: true, name: true } },
                payment: true
            },
            orderBy: { createdAt: 'desc' }
        });
        res.status(200).json({ orders });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Gagal mengambil pesanan' });
    }
});

// GET: Lihat pesanan masuk (Penjual)
/**
 * @swagger
 * /orders/seller:
 *   get:
 *     summary: "[PENJUAL] Lihat pesanan masuk ke toko"
 *     tags: [Order]
 *     parameters:
 *       - $ref: '#/components/parameters/UserIdHeader'
 *       - $ref: '#/components/parameters/UserRoleHeader'
 *       - $ref: '#/components/parameters/UserNameHeader'
 *     responses:
 *       200:
 *         description: Daftar pesanan masuk untuk penjual
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 orders:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/OrderDetail'
 *       401:
 *         description: Anda harus login
 *       403:
 *         description: Akses ditolak, hanya PENJUAL
 *       500:
 *         description: Gagal mengambil pesanan penjual
 */
router.get('/seller', requireAuth, requireRole('PENJUAL'), async (req, res) => {
    try {
        const orders = await prisma.order.findMany({
            where: { sellerId: req.user.userId },
            include: {
                items: { include: { menu: true } },
                buyer: { select: { id: true, name: true } },
                payment: true
            },
            orderBy: { createdAt: 'desc' }
        });
        res.status(200).json({ orders });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Gagal mengambil pesanan penjual' });
    }
});

// GET: Rekap penjualan harian (Penjual) — CAP-06
/**
 * @swagger
 * /orders/seller/summary:
 *   get:
 *     summary: "[PENJUAL] Rekap penjualan harian (CAP-06)"
 *     tags: [Order]
 *     parameters:
 *       - $ref: '#/components/parameters/UserIdHeader'
 *       - $ref: '#/components/parameters/UserRoleHeader'
 *       - $ref: '#/components/parameters/UserNameHeader'
 *     responses:
 *       200:
 *         description: Rekap penjualan hari ini
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 summary:
 *                   type: object
 *                   properties:
 *                     date:
 *                       type: string
 *                       example: "2026-05-25"
 *                     totalOrders:
 *                       type: integer
 *                       example: 15
 *                     completedOrders:
 *                       type: integer
 *                       example: 10
 *                     activeOrders:
 *                       type: integer
 *                       example: 5
 *                     totalRevenue:
 *                       type: integer
 *                       example: 450000
 *                     topItems:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           name:
 *                             type: string
 *                             example: "Nasi Goreng"
 *                           quantity:
 *                             type: integer
 *                             example: 20
 *                           revenue:
 *                             type: integer
 *                             example: 300000
 *       401:
 *         description: Anda harus login
 *       403:
 *         description: Akses ditolak, hanya PENJUAL
 *       500:
 *         description: Gagal mengambil rekap harian
 */
router.get('/seller/summary', requireAuth, requireRole('PENJUAL'), async (req, res) => {
    try {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);

        const todayOrders = await prisma.order.findMany({
            where: {
                sellerId: req.user.userId,
                createdAt: { gte: today, lt: tomorrow },
                status: { in: ['PAID', 'PREPARING', 'READY', 'COMPLETED'] }
            },
            include: { items: { include: { menu: true } } }
        });

        const totalRevenue = todayOrders.reduce((sum, o) => sum + o.totalAmount, 0);
        const completedOrders = todayOrders.filter(o => o.status === 'COMPLETED').length;
        const activeOrders = todayOrders.filter(o => ['PAID', 'PREPARING', 'READY'].includes(o.status)).length;

        // Hitung item terlaris
        const itemCounts = {};
        todayOrders.forEach(order => {
            order.items.forEach(item => {
                const name = item.menu.name;
                if (!itemCounts[name]) itemCounts[name] = { name, quantity: 0, revenue: 0 };
                itemCounts[name].quantity += item.quantity;
                itemCounts[name].revenue += item.price * item.quantity;
            });
        });
        const topItems = Object.values(itemCounts).sort((a, b) => b.quantity - a.quantity).slice(0, 5);

        res.status(200).json({
            summary: {
                date: today.toISOString().split('T')[0],
                totalOrders: todayOrders.length,
                completedOrders,
                activeOrders,
                totalRevenue,
                topItems
            }
        });
    } catch (error) {
        console.error('Summary Error:', error);
        res.status(500).json({ error: 'Gagal mengambil rekap harian' });
    }
});

// GET: Admin - Lihat semua pesanan
/**
 * @swagger
 * /orders/all:
 *   get:
 *     summary: "[ADMIN] Lihat semua pesanan di sistem"
 *     tags: [Order]
 *     parameters:
 *       - $ref: '#/components/parameters/UserIdHeader'
 *       - $ref: '#/components/parameters/UserRoleHeader'
 *       - $ref: '#/components/parameters/UserNameHeader'
 *     responses:
 *       200:
 *         description: Seluruh pesanan di sistem
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 orders:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/OrderDetail'
 *       401:
 *         description: Anda harus login
 *       403:
 *         description: Akses ditolak, hanya ADMIN
 *       500:
 *         description: Gagal mengambil semua pesanan
 */
router.get('/all', requireAuth, requireRole('ADMIN'), async (req, res) => {
    try {
        const orders = await prisma.order.findMany({
            include: {
                items: { include: { menu: true } },
                buyer: { select: { id: true, name: true } },
                seller: { select: { id: true, name: true } },
                payment: true
            },
            orderBy: { createdAt: 'desc' }
        });
        res.status(200).json({ orders });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Gagal mengambil semua pesanan' });
    }
});

// PATCH: Update status pesanan (Penjual & Admin)
/**
 * @swagger
 * /orders/{id}/status:
 *   patch:
 *     summary: "[PENJUAL/ADMIN] Update status pesanan"
 *     tags: [Order]
 *     parameters:
 *       - $ref: '#/components/parameters/UserIdHeader'
 *       - $ref: '#/components/parameters/UserRoleHeader'
 *       - $ref: '#/components/parameters/UserNameHeader'
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: ID pesanan
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [status]
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [PREPARING, READY, COMPLETED, CANCELLED, REJECTED]
 *                 example: "PREPARING"
 *                 description: "Status baru pesanan"
 *     responses:
 *       200:
 *         description: Status pesanan berhasil diubah
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 order:
 *                   $ref: '#/components/schemas/OrderBasic'
 *       400:
 *         description: Status tidak valid
 *       401:
 *         description: Anda harus login
 *       403:
 *         description: Akses ditolak
 *       404:
 *         description: Pesanan tidak ditemukan atau akses ditolak
 *       500:
 *         description: Gagal mengubah status pesanan
 */
router.patch('/:id/status', requireAuth, async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;
        const allowedStatuses = ['PREPARING', 'READY', 'COMPLETED', 'CANCELLED', 'REJECTED'];

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({ error: `Status harus salah satu dari: ${allowedStatuses.join(', ')}` });
        }

        const order = await prisma.order.findUnique({ where: { id } });
        if (!order) {
            return res.status(404).json({ error: 'Pesanan tidak ditemukan' });
        }

        // Only seller of the order OR an ADMIN can update the status
        if (req.user.userRole !== 'ADMIN' && order.sellerId !== req.user.userId) {
            return res.status(403).json({ error: 'Akses ditolak, Anda bukan pemilik toko ini atau Admin' });
        }

        const previousStatus = order.status;
        const updatedOrder = await prisma.order.update({
            where: { id },
            data: { status }
        });

        // Publish event ke RabbitMQ untuk Notification Service
        if (rabbitChannel) {
            try {
                const event = JSON.stringify({
                    type: 'ORDER_STATUS_CHANGED',
                    orderId: updatedOrder.id,
                    buyerId: updatedOrder.buyerId,
                    sellerId: updatedOrder.sellerId,
                    previousStatus,
                    newStatus: status,
                    sellerName: req.user.name,
                    timestamp: new Date().toISOString()
                });
                rabbitChannel.sendToQueue('ORDER_NOTIFICATIONS', Buffer.from(event));
                console.log(`Published ORDER_STATUS_CHANGED: ${previousStatus} → ${status} for Order:`, updatedOrder.id);
            } catch (err) {
                console.error('Failed to publish status change event:', err);
            }
        }

        res.status(200).json({ message: `Status pesanan diubah ke ${status}`, order: updatedOrder });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Gagal mengubah status pesanan' });
    }
});

/**
 * @swagger
 * components:
 *   schemas:
 *     OrderBasic:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *         buyerId:
 *           type: string
 *         sellerId:
 *           type: string
 *         totalAmount:
 *           type: integer
 *           example: 30000
 *         status:
 *           type: string
 *           enum: [PENDING, PAID, PREPARING, READY, COMPLETED, CANCELLED, REJECTED]
 *           example: "PENDING"
 *         createdAt:
 *           type: string
 *           format: date-time
 *         updatedAt:
 *           type: string
 *           format: date-time
 *     OrderDetail:
 *       allOf:
 *         - $ref: '#/components/schemas/OrderBasic'
 *         - type: object
 *           properties:
 *             items:
 *               type: array
 *               items:
 *                 type: object
 *                 properties:
 *                   id:
 *                     type: string
 *                   menuId:
 *                     type: string
 *                   quantity:
 *                     type: integer
 *                   price:
 *                     type: integer
 *                   menu:
 *                     $ref: '#/components/schemas/Menu'
 *             seller:
 *               type: object
 *               properties:
 *                 id:
 *                   type: string
 *                 name:
 *                   type: string
 *             buyer:
 *               type: object
 *               properties:
 *                 id:
 *                   type: string
 *                 name:
 *                   type: string
 *             payment:
 *               $ref: '#/components/schemas/Payment'
 *     Payment:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *         orderId:
 *           type: string
 *         midtransOrderId:
 *           type: string
 *         snapToken:
 *           type: string
 *         paymentMethod:
 *           type: string
 *         status:
 *           type: string
 *           enum: [PENDING, SUCCESS, FAILED, CHALLENGE]
 *         amount:
 *           type: integer
 *         createdAt:
 *           type: string
 *           format: date-time
 */

module.exports = router;
module.exports.setChannel = setChannel;
