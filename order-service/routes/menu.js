const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { requireAuth, requireRole } = require('../middleware/userContext');

const router = express.Router();
const prisma = new PrismaClient();

// Simple In-Memory Cache
let topSellingCache = {
    data: null,
    expiry: 0
};
const CACHE_TTL = 5 * 60 * 1000; // 5 Menit

// GET: Lihat menu terlaris (Public)
/**
 * @swagger
 * /menu/top-selling:
 *   get:
 *     summary: Lihat menu terlaris berdasarkan jumlah pesanan (Public)
 *     tags: [Menu]
 *     responses:
 *       200:
 *         description: Daftar menu terlaris berhasil diambil
 *       500:
 *         description: Gagal mengambil data menu terlaris
 */
router.get('/top-selling', async (req, res) => {
    try {
        const now = Date.now();
        if (topSellingCache.data && topSellingCache.expiry > now) {
            return res.status(200).json({ menus: topSellingCache.data, fromCache: true });
        }

        // Ambil data menu terlaris dari OrderItem yang status pesanannya sukses
        const topMenus = await prisma.orderItem.groupBy({
            by: ['menuId'],
            _sum: { quantity: true },
            where: {
                order: {
                    status: { in: ['PAID', 'PREPARING', 'READY', 'COMPLETED'] }
                }
            },
            orderBy: {
                _sum: { quantity: 'desc' }
            },
            take: 3
        });

        const menuIds = topMenus.map(m => m.menuId);
        const menus = await prisma.menu.findMany({
            where: { id: { in: menuIds } },
            include: {
                seller: {
                    select: { id: true, name: true, stand: true }
                }
            }
        });

        // Map back to include sold count
        const result = topMenus.map(tm => {
            const menu = menus.find(m => m.id === tm.menuId);
            return {
                ...menu,
                soldCount: tm._sum.quantity
            };
        }).filter(m => m.id); // Filter out if menu was deleted but order exists

        // Update Cache
        topSellingCache = {
            data: result,
            expiry: now + CACHE_TTL
        };

        res.status(200).json({ menus: result, fromCache: false });
    } catch (error) {
        console.error('Top Selling Error:', error);
        res.status(500).json({ error: 'Gagal mengambil data menu terlaris' });
    }
});

// GET: Lihat semua menu (Public)
/**
 * @swagger
 * /menu:
 *   get:
 *     summary: Lihat semua menu yang tersedia (Public)
 *     tags: [Menu]
 *     responses:
 *       200:
 *         description: Daftar menu berhasil diambil
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 menus:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/MenuWithSeller'
 *       500:
 *         description: Gagal mengambil data menu
 */
router.get('/', async (req, res) => {
    try {
        const menus = await prisma.menu.findMany({
            where: { isAvailable: true },
            include: {
                seller: {
                    select: { id: true, name: true, storeImage: true, stand: true }
                }
            },
            orderBy: { createdAt: 'desc' }
        });
        res.status(200).json({ menus });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Gagal mengambil data menu' });
    }
});

// GET: Lihat menu milik penjual tertentu
/**
 * @swagger
 * /menu/my:
 *   get:
 *     summary: "[PENJUAL] Lihat menu milik penjual yang login"
 *     tags: [Menu]
 *     parameters:
 *       - $ref: '#/components/parameters/UserIdHeader'
 *       - $ref: '#/components/parameters/UserRoleHeader'
 *       - $ref: '#/components/parameters/UserNameHeader'
 *     responses:
 *       200:
 *         description: Daftar menu penjual berhasil diambil
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 menus:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Menu'
 *       401:
 *         description: Anda harus login
 *       403:
 *         description: Akses ditolak, hanya PENJUAL
 *       500:
 *         description: Gagal mengambil menu penjual
 */
router.get('/my', requireAuth, requireRole('PENJUAL'), async (req, res) => {
    try {
        const menus = await prisma.menu.findMany({
            where: { sellerId: req.user.userId },
            orderBy: { createdAt: 'desc' }
        });
        res.status(200).json({ menus });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Gagal mengambil menu penjual' });
    }
});

// POST: Tambah menu baru (Penjual only)
/**
 * @swagger
 * /menu:
 *   post:
 *     summary: "[PENJUAL] Tambah menu baru"
 *     tags: [Menu]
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
 *             required: [name, price]
 *             properties:
 *               name:
 *                 type: string
 *                 example: "Nasi Goreng Spesial"
 *               description:
 *                 type: string
 *                 example: "Nasi goreng dengan telur, ayam, dan kerupuk"
 *               price:
 *                 type: integer
 *                 example: 15000
 *               image:
 *                 type: string
 *                 example: "https://example.com/nasgor.jpg"
 *               category:
 *                 type: string
 *                 example: "Makanan Berat"
 *     responses:
 *       201:
 *         description: Menu berhasil ditambahkan
 *       400:
 *         description: Nama dan harga menu wajib diisi
 *       401:
 *         description: Anda harus login
 *       403:
 *         description: Akses ditolak, hanya PENJUAL
 *       500:
 *         description: Gagal menambah menu
 */
router.post('/', requireAuth, requireRole('PENJUAL'), async (req, res) => {
    try {
        const { name, description, price, image, category } = req.body;
        if (!name || !price) {
            return res.status(400).json({ error: 'Nama dan harga menu wajib diisi' });
        }

        const menu = await prisma.menu.create({
            data: {
                name,
                description: description || null,
                price: parseInt(price),
                image: image || null,
                category: category || null,
                sellerId: req.user.userId
            }
        });
        res.status(201).json({ message: 'Menu berhasil ditambahkan', menu });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Gagal menambah menu' });
    }
});

// PUT: Update menu (Penjual only, hanya menu miliknya)
/**
 * @swagger
 * /menu/{id}:
 *   put:
 *     summary: "[PENJUAL] Update menu miliknya"
 *     tags: [Menu]
 *     parameters:
 *       - $ref: '#/components/parameters/UserIdHeader'
 *       - $ref: '#/components/parameters/UserRoleHeader'
 *       - $ref: '#/components/parameters/UserNameHeader'
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: ID menu
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               description:
 *                 type: string
 *               price:
 *                 type: integer
 *               image:
 *                 type: string
 *               category:
 *                 type: string
 *               isAvailable:
 *                 type: boolean
 *     responses:
 *       200:
 *         description: Menu berhasil diperbarui
 *       404:
 *         description: Menu tidak ditemukan atau bukan milik Anda
 *       500:
 *         description: Gagal mengubah menu
 */
router.put('/:id', requireAuth, requireRole('PENJUAL'), async (req, res) => {
    try {
        const { id } = req.params;
        const existingMenu = await prisma.menu.findUnique({ where: { id } });

        if (!existingMenu || existingMenu.sellerId !== req.user.userId) {
            return res.status(404).json({ error: 'Menu tidak ditemukan atau bukan milik Anda' });
        }

        const { name, description, price, image, category, isAvailable } = req.body;
        const menu = await prisma.menu.update({
            where: { id },
            data: {
                name: name || existingMenu.name,
                description: description !== undefined ? description : existingMenu.description,
                price: price ? parseInt(price) : existingMenu.price,
                image: image !== undefined ? image : existingMenu.image,
                category: category !== undefined ? category : existingMenu.category,
                isAvailable: isAvailable !== undefined ? isAvailable : existingMenu.isAvailable
            }
        });
        res.status(200).json({ message: 'Menu berhasil diperbarui', menu });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Gagal mengubah menu' });
    }
});

// DELETE: Hapus menu (Penjual only)
/**
 * @swagger
 * /menu/{id}:
 *   delete:
 *     summary: "[PENJUAL] Hapus menu miliknya"
 *     tags: [Menu]
 *     parameters:
 *       - $ref: '#/components/parameters/UserIdHeader'
 *       - $ref: '#/components/parameters/UserRoleHeader'
 *       - $ref: '#/components/parameters/UserNameHeader'
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: ID menu yang akan dihapus
 *     responses:
 *       200:
 *         description: Menu berhasil dihapus
 *       404:
 *         description: Menu tidak ditemukan atau bukan milik Anda
 *       500:
 *         description: Gagal menghapus menu
 */
router.delete('/:id', requireAuth, requireRole('PENJUAL'), async (req, res) => {
    try {
        const { id } = req.params;
        const existingMenu = await prisma.menu.findUnique({ where: { id } });

        if (!existingMenu || existingMenu.sellerId !== req.user.userId) {
            return res.status(404).json({ error: 'Menu tidak ditemukan atau bukan milik Anda' });
        }

        await prisma.menu.delete({ where: { id } });
        res.status(200).json({ message: 'Menu berhasil dihapus' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Gagal menghapus menu' });
    }
});

/**
 * @swagger
 * components:
 *   schemas:
 *     Menu:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *         name:
 *           type: string
 *           example: "Nasi Goreng Spesial"
 *         description:
 *           type: string
 *         price:
 *           type: integer
 *           example: 15000
 *         image:
 *           type: string
 *         category:
 *           type: string
 *           example: "Makanan Berat"
 *         isAvailable:
 *           type: boolean
 *         sellerId:
 *           type: string
 *         createdAt:
 *           type: string
 *           format: date-time
 *     MenuWithSeller:
 *       allOf:
 *         - $ref: '#/components/schemas/Menu'
 *         - type: object
 *           properties:
 *             seller:
 *               type: object
 *               properties:
 *                 id:
 *                   type: string
 *                 name:
 *                   type: string
 *                 storeImage:
 *                   type: string
 *                 stand:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: string
 *                     name:
 *                       type: string
 */

module.exports = router;
