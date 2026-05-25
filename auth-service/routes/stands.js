const express = require('express');
const { PrismaClient } = require('@prisma/client');

const router = express.Router();
const prisma = new PrismaClient();

// GET: Lihat semua stand
/**
 * @swagger
 * /stands:
 *   get:
 *     summary: Lihat semua stand/gerai
 *     tags: [Stand]
 *     parameters:
 *       - in: query
 *         name: available
 *         schema:
 *           type: string
 *           enum: ["true", "false"]
 *         description: "Filter berdasarkan ketersediaan stand. Kirim 'true' untuk hanya stand yang tersedia."
 *     responses:
 *       200:
 *         description: Daftar stand berhasil diambil
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 stands:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/StandWithSellers'
 *       500:
 *         description: Gagal mengambil data stand
 */
router.get('/', async (req, res) => {
    try {
        const { available } = req.query;
        let where = {};
        if (available === 'true') where.isAvailable = true;
        
        const stands = await prisma.stand.findMany({
            where,
            orderBy: { createdAt: 'desc' },
            include: { sellers: { select: { id: true, name: true, isActive: true } } }
        });
        res.status(200).json({ stands });
    } catch (error) {
        console.error('Get Stands Error:', error);
        res.status(500).json({ error: 'Gagal mengambil data stand' });
    }
});

// POST: Tambah stand baru
/**
 * @swagger
 * /stands:
 *   post:
 *     summary: Tambah stand/gerai baru
 *     tags: [Stand]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name]
 *             properties:
 *               name:
 *                 type: string
 *                 example: "Stand A1 - Pojok Selatan"
 *               description:
 *                 type: string
 *                 example: "Stand di pojok selatan lantai 1 kantin"
 *               image:
 *                 type: string
 *                 example: "https://example.com/stand-a1.jpg"
 *     responses:
 *       201:
 *         description: Stand berhasil ditambahkan
 *       400:
 *         description: Nama stand wajib diisi
 *       500:
 *         description: Gagal menambah stand
 */
router.post('/', async (req, res) => {
    try {
        const { name, description, image } = req.body;
        if (!name) return res.status(400).json({ error: 'Nama stand wajib diisi' });

        const stand = await prisma.stand.create({
            data: { name, description, image }
        });
        res.status(201).json({ message: 'Stand berhasil ditambahkan', stand });
    } catch (error) {
        console.error('Create Stand Error:', error);
        res.status(500).json({ error: 'Gagal menambah stand' });
    }
});

// PUT: Update stand
/**
 * @swagger
 * /stands/{id}:
 *   put:
 *     summary: Update data stand
 *     tags: [Stand]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: ID stand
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
 *               image:
 *                 type: string
 *               isAvailable:
 *                 type: boolean
 *     responses:
 *       200:
 *         description: Stand berhasil diperbarui
 *       500:
 *         description: Gagal memperbarui stand
 */
router.put('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { name, description, image, isAvailable } = req.body;
        
        const data = {};
        if (name !== undefined) data.name = name;
        if (description !== undefined) data.description = description;
        if (image !== undefined) data.image = image;
        if (isAvailable !== undefined) data.isAvailable = isAvailable;

        const stand = await prisma.stand.update({
            where: { id },
            data
        });
        res.status(200).json({ message: 'Stand berhasil diperbarui', stand });
    } catch (error) {
        console.error('Update Stand Error:', error);
        res.status(500).json({ error: 'Gagal memperbarui stand' });
    }
});

// DELETE: Hapus stand
/**
 * @swagger
 * /stands/{id}:
 *   delete:
 *     summary: Hapus stand
 *     tags: [Stand]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: ID stand yang akan dihapus
 *     responses:
 *       200:
 *         description: Stand berhasil dihapus
 *       400:
 *         description: Stand sedang ditempati penjual aktif
 *       500:
 *         description: Gagal menghapus stand
 */
router.delete('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const stand = await prisma.stand.findUnique({
            where: { id },
            include: { sellers: true }
        });
        
        if (stand && stand.sellers.some(s => s.isActive)) {
            return res.status(400).json({ error: 'Tidak bisa menghapus stand yang sedang ditempati penjual aktif' });
        }

        await prisma.stand.delete({ where: { id } });
        res.status(200).json({ message: 'Stand berhasil dihapus' });
    } catch (error) {
        console.error('Delete Stand Error:', error);
        res.status(500).json({ error: 'Gagal menghapus stand' });
    }
});

/**
 * @swagger
 * components:
 *   schemas:
 *     StandWithSellers:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *         name:
 *           type: string
 *           example: "Stand A1 - Pojok Selatan"
 *         description:
 *           type: string
 *         image:
 *           type: string
 *         isAvailable:
 *           type: boolean
 *         createdAt:
 *           type: string
 *           format: date-time
 *         sellers:
 *           type: array
 *           items:
 *             type: object
 *             properties:
 *               id:
 *                 type: string
 *               name:
 *                 type: string
 *               isActive:
 *                 type: boolean
 */

module.exports = router;
