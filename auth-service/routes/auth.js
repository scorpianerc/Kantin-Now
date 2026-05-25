const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { PrismaClient } = require('@prisma/client');
const { authenticateToken, requireRole, JWT_SECRET } = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

// ========================
// ENDPOINT: REGISTER
// ========================
/**
 * @swagger
 * /auth/register:
 *   post:
 *     summary: Registrasi akun baru (Mahasiswa / Penjual)
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, email, password]
 *             properties:
 *               name:
 *                 type: string
 *                 example: "Budi Santoso"
 *               email:
 *                 type: string
 *                 format: email
 *                 example: "budi@student.ub.ac.id"
 *               password:
 *                 type: string
 *                 format: password
 *                 example: "rahasia123"
 *               role:
 *                 type: string
 *                 enum: [USER, PENJUAL]
 *                 default: USER
 *                 description: "Role akun. Default: USER (mahasiswa)."
 *               phone:
 *                 type: string
 *                 example: "081234567890"
 *               standId:
 *                 type: string
 *                 description: "ID stand (wajib jika role = PENJUAL)"
 *                 example: "uuid-stand-id"
 *     responses:
 *       201:
 *         description: Registrasi berhasil
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 user:
 *                   $ref: '#/components/schemas/UserBasic'
 *       400:
 *         description: Data wajib belum lengkap
 *       409:
 *         description: Email sudah terdaftar
 *       500:
 *         description: Gagal melakukan registrasi
 */
router.post('/register', async (req, res) => {
    try {
        const { name, email, password, role, phone, standId } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({ error: 'Nama, email, dan password wajib diisi' });
        }

        const allowedRoles = ['USER', 'PENJUAL'];
        const userRole = role && allowedRoles.includes(role.toUpperCase()) ? role.toUpperCase() : 'USER';

        const existingUser = await prisma.user.findUnique({ where: { email } });
        if (existingUser) {
            return res.status(409).json({ error: 'Email sudah terdaftar' });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        const user = await prisma.user.create({
            data: {
                name,
                email,
                password: hashedPassword,
                role: userRole,
                phone: phone || null,
                standId: userRole === 'PENJUAL' ? standId || null : null,
                isActive: userRole === 'USER' ? true : false
            }
        });

        res.status(201).json({
            message: userRole === 'PENJUAL'
                ? 'Pendaftaran penjual berhasil. Menunggu persetujuan Admin.'
                : 'Registrasi berhasil!',
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role,
                isActive: user.isActive
            }
        });
    } catch (error) {
        console.error('Register Error:', error);
        res.status(500).json({ error: 'Gagal melakukan registrasi' });
    }
});

// ========================
// ENDPOINT: LOGIN
// ========================
/**
 * @swagger
 * /auth/login:
 *   post:
 *     summary: Login dan dapatkan JWT token
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: "budi@student.ub.ac.id"
 *               password:
 *                 type: string
 *                 format: password
 *                 example: "rahasia123"
 *     responses:
 *       200:
 *         description: Login berhasil, token JWT dikembalikan
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "Login berhasil"
 *                 token:
 *                   type: string
 *                   description: "JWT token untuk autentikasi"
 *                   example: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
 *                 user:
 *                   $ref: '#/components/schemas/UserBasic'
 *       400:
 *         description: Email dan password wajib diisi
 *       401:
 *         description: Email atau password salah
 *       403:
 *         description: Akun belum diaktifkan oleh Admin
 *       500:
 *         description: Gagal melakukan login
 */
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ error: 'Email dan password wajib diisi' });
        }

        const user = await prisma.user.findUnique({ where: { email } });
        if (!user) {
            return res.status(401).json({ error: 'Email atau password salah' });
        }

        if (!user.isActive) {
            return res.status(403).json({ error: 'Akun Anda belum diaktifkan oleh Admin' });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(401).json({ error: 'Email atau password salah' });
        }

        const token = jwt.sign(
            { userId: user.id, email: user.email, role: user.role, name: user.name },
            JWT_SECRET,
            { expiresIn: '24h' }
        );

        res.status(200).json({
            message: 'Login berhasil',
            token,
            user: { id: user.id, name: user.name, email: user.email, role: user.role }
        });
    } catch (error) {
        console.error('Login Error:', error);
        res.status(500).json({ error: 'Gagal melakukan login' });
    }
});

// ========================
// ENDPOINT: GET PROFILE
// ========================
/**
 * @swagger
 * /auth/profile:
 *   get:
 *     summary: Ambil profil user yang sedang login
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Berhasil mengambil profil user
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 user:
 *                   $ref: '#/components/schemas/UserProfile'
 *       401:
 *         description: Token tidak valid atau tidak ditemukan
 *       404:
 *         description: User tidak ditemukan
 *       500:
 *         description: Gagal mengambil profil
 */
router.get('/profile', authenticateToken, async (req, res) => {
    try {
        const user = await prisma.user.findUnique({
            where: { id: req.user.userId },
            select: { id: true, name: true, email: true, role: true, phone: true, isActive: true, createdAt: true, storeImage: true, stand: true, bankName: true, bankAccount: true, bankHolder: true }
        });

        if (!user) {
            return res.status(404).json({ error: 'User tidak ditemukan' });
        }

        res.status(200).json({ user });
    } catch (error) {
        console.error('Profile Error:', error);
        res.status(500).json({ error: 'Gagal mengambil profil' });
    }
});

// ========================
// ENDPOINT: ADMIN - Lihat semua User
// ========================
/**
 * @swagger
 * /auth/users:
 *   get:
 *     summary: "[ADMIN] Lihat daftar semua user"
 *     tags: [Auth - Admin]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Berhasil mengambil daftar user
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 users:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/UserProfile'
 *       401:
 *         description: Token tidak valid
 *       403:
 *         description: Akses ditolak, hanya ADMIN
 *       500:
 *         description: Gagal mengambil data user
 */
router.get('/users', authenticateToken, requireRole('ADMIN'), async (req, res) => {
    try {
        const users = await prisma.user.findMany({
            select: { id: true, name: true, email: true, role: true, isActive: true, phone: true, createdAt: true, stand: true, bankName: true, bankAccount: true, bankHolder: true, menus: true },
            orderBy: { createdAt: 'desc' }
        });

        res.status(200).json({ users });
    } catch (error) {
        console.error('Get Users Error:', error);
        res.status(500).json({ error: 'Gagal mengambil data user' });
    }
});

// ========================
// ENDPOINT: ADMIN - Setujui / Tolak Penjual
// ========================
/**
 * @swagger
 * /auth/users/{id}/activate:
 *   patch:
 *     summary: "[ADMIN] Aktifkan / Nonaktifkan akun user"
 *     tags: [Auth - Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: ID user yang akan diubah statusnya
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [isActive]
 *             properties:
 *               isActive:
 *                 type: boolean
 *                 example: true
 *                 description: "true = aktifkan, false = nonaktifkan"
 *     responses:
 *       200:
 *         description: Status akun berhasil diubah
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 user:
 *                   $ref: '#/components/schemas/UserBasic'
 *       400:
 *         description: Stand tidak ditemukan atau sudah terisi
 *       401:
 *         description: Token tidak valid
 *       403:
 *         description: Akses ditolak, hanya ADMIN
 *       404:
 *         description: User tidak ditemukan
 *       500:
 *         description: Gagal mengubah status akun
 */
router.patch('/users/:id/activate', authenticateToken, requireRole('ADMIN'), async (req, res) => {
    try {
        const { id } = req.params;
        const { isActive } = req.body;

        const existingUser = await prisma.user.findUnique({ where: { id } });
        if (!existingUser) return res.status(404).json({ error: 'User tidak ditemukan' });

        if (existingUser.role === 'PENJUAL' && existingUser.standId) {
            if (isActive) {
                const stand = await prisma.stand.findUnique({ where: { id: existingUser.standId } });
                if (!stand) return res.status(400).json({ error: 'Stand tidak ditemukan' });
                if (!stand.isAvailable) return res.status(400).json({ error: 'Stand sudah terisi oleh penjual lain. Gagal menyetujui.' });
                await prisma.stand.update({ where: { id: stand.id }, data: { isAvailable: false } });
            } else {
                await prisma.stand.update({ where: { id: existingUser.standId }, data: { isAvailable: true } });
            }
        }

        const user = await prisma.user.update({
            where: { id },
            data: { isActive },
            select: { id: true, name: true, email: true, role: true, isActive: true }
        });

        res.status(200).json({
            message: isActive ? 'Akun berhasil diaktifkan' : 'Akun berhasil dinonaktifkan',
            user
        });
    } catch (error) {
        console.error('Activate Error:', error);
        res.status(500).json({ error: 'Gagal mengubah status akun' });
    }
});

// DELETE /auth/users/:id - Admin: reject/delete user account
router.delete('/users/:id', authenticateToken, requireRole('ADMIN'), async (req, res) => {
    try {
        const { id } = req.params;
        const userToDelete = await prisma.user.findUnique({ where: { id } });
        if (!userToDelete) return res.status(404).json({ error: 'User tidak ditemukan' });

        // If they occupy a stand, make it available again
        if (userToDelete.standId) {
            await prisma.stand.update({
                where: { id: userToDelete.standId },
                data: { isAvailable: true }
            });
        }

        await prisma.user.delete({ where: { id } });
        res.status(200).json({ message: 'User berhasil dihapus/ditolak' });
    } catch (error) {
        console.error('Delete User Error:', error);
        res.status(500).json({ error: 'Gagal menghapus/menolak user' });
    }
});

// ========================
// ENDPOINT: ADMIN - Update seller's stand
// ========================
router.put('/users/:id/stand', authenticateToken, requireRole('ADMIN'), async (req, res) => {
    try {
        const { id } = req.params;
        const { standId } = req.body; // New standId (could be string or null)

        const userToUpdate = await prisma.user.findUnique({ where: { id } });
        if (!userToUpdate) return res.status(404).json({ error: 'User tidak ditemukan' });
        if (userToUpdate.role !== 'PENJUAL') return res.status(400).json({ error: 'User bukan merupakan Penjual' });

        if (standId !== userToUpdate.standId) {
            // Liberate old stand if they had one
            if (userToUpdate.standId) {
                await prisma.stand.update({
                    where: { id: userToUpdate.standId },
                    data: { isAvailable: true }
                });
            }

            // Occupy new stand if provided
            if (standId) {
                const newStand = await prisma.stand.findUnique({ where: { id: standId } });
                if (!newStand) return res.status(404).json({ error: 'Stand tidak ditemukan' });
                if (!newStand.isAvailable) {
                    return res.status(400).json({ error: 'Stand sudah ditempati oleh penjual lain' });
                }

                await prisma.stand.update({
                    where: { id: standId },
                    data: { isAvailable: false }
                });
            }

            // Update user standId
            await prisma.user.update({
                where: { id },
                data: { standId: standId || null }
            });
        }

        res.status(200).json({ message: 'Stand penjual berhasil diperbarui' });
    } catch (error) {
        console.error('Admin Update Stand Error:', error);
        res.status(500).json({ error: 'Gagal memperbarui stand penjual' });
    }
});

// ========================
// ENDPOINT: UPDATE PROFILE
// ========================
/**
 * @swagger
 * /auth/users/profile:
 *   put:
 *     summary: Update profil user yang sedang login
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 example: "Budi Santoso Update"
 *               phone:
 *                 type: string
 *                 example: "089876543210"
 *               storeImage:
 *                 type: string
 *                 description: "URL atau base64 gambar toko (untuk Penjual)"
 *                 example: "https://example.com/store.jpg"
 *     responses:
 *       200:
 *         description: Profil berhasil diperbarui
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 user:
 *                   $ref: '#/components/schemas/UserBasic'
 *       401:
 *         description: Token tidak valid
 *       500:
 *         description: Gagal memperbarui profil
 */
router.put('/users/profile', authenticateToken, async (req, res) => {
    try {
        const { storeImage, phone, name, bankName, bankAccount, bankHolder, standId } = req.body;
        
        const dataToUpdate = {};
        if (storeImage !== undefined) dataToUpdate.storeImage = storeImage;
        if (phone !== undefined) dataToUpdate.phone = phone;
        if (name !== undefined) dataToUpdate.name = name;
        if (bankName !== undefined) dataToUpdate.bankName = bankName;
        if (bankAccount !== undefined) dataToUpdate.bankAccount = bankAccount;
        if (bankHolder !== undefined) dataToUpdate.bankHolder = bankHolder;

        // Fetch current user details to check for stand changes
        const existingUser = await prisma.user.findUnique({
            where: { id: req.user.userId },
            select: { standId: true, role: true }
        });

        if (standId !== undefined && existingUser.role === 'PENJUAL') {
            if (standId !== existingUser.standId) {
                // If they had an old stand, make it available
                if (existingUser.standId) {
                    await prisma.stand.update({
                        where: { id: existingUser.standId },
                        data: { isAvailable: true }
                    });
                }

                // If they are selecting a new stand (not null)
                if (standId) {
                    const newStand = await prisma.stand.findUnique({ where: { id: standId } });
                    if (!newStand) {
                        return res.status(400).json({ error: 'Stand tidak ditemukan' });
                    }
                    if (!newStand.isAvailable) {
                        return res.status(400).json({ error: 'Stand sudah ditempati oleh penjual lain' });
                    }

                    // Mark new stand as unavailable
                    await prisma.stand.update({
                        where: { id: standId },
                        data: { isAvailable: false }
                    });
                }

                dataToUpdate.standId = standId || null;
            }
        }

        const updatedUser = await prisma.user.update({
            where: { id: req.user.userId },
            data: dataToUpdate,
            select: { id: true, name: true, email: true, role: true, storeImage: true, phone: true, bankName: true, bankAccount: true, bankHolder: true, stand: true }
        });

        res.status(200).json({ message: 'Profil berhasil diperbarui', user: updatedUser });
    } catch (error) {
        console.error('Update Profile Error:', error);
        res.status(500).json({ error: 'Gagal memperbarui profil' });
    }
});

/**
 * @swagger
 * components:
 *   schemas:
 *     UserBasic:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *           example: "a1b2c3d4-e5f6-7890-abcd-ef1234567890"
 *         name:
 *           type: string
 *           example: "Budi Santoso"
 *         email:
 *           type: string
 *           example: "budi@student.ub.ac.id"
 *         role:
 *           type: string
 *           enum: [ADMIN, PENJUAL, USER]
 *           example: "USER"
 *         isActive:
 *           type: boolean
 *           example: true
 *     UserProfile:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *         name:
 *           type: string
 *         email:
 *           type: string
 *         role:
 *           type: string
 *           enum: [ADMIN, PENJUAL, USER]
 *         phone:
 *           type: string
 *         isActive:
 *           type: boolean
 *         createdAt:
 *           type: string
 *           format: date-time
 *         storeImage:
 *           type: string
 *         stand:
 *           $ref: '#/components/schemas/Stand'
 *     Stand:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *         name:
 *           type: string
 *         description:
 *           type: string
 *         image:
 *           type: string
 *         isAvailable:
 *           type: boolean
 */

module.exports = router;
