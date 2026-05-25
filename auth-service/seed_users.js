const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function seed() {
    const salt = await bcrypt.genSalt(10);
    const password = await bcrypt.hash('password123', salt);

    const users = [
        {
            email: 'admin@kantinnow.com',
            name: 'System Admin',
            password,
            role: 'ADMIN',
            isActive: true,
        },
        {
            email: 'penjual@kantinnow.com',
            name: 'Kantin Bu Joko',
            password,
            role: 'PENJUAL',
            isActive: true, // Already active for testing
        },
        {
            email: 'mahasiswa@kantinnow.com',
            name: 'Budi Mahasiswa',
            password,
            role: 'USER',
            isActive: true,
        }
    ];

    for (const u of users) {
        const exists = await prisma.user.findUnique({ where: { email: u.email } });
        if (!exists) {
            await prisma.user.create({ data: u });
            console.log(`Created ${u.email} as ${u.role}`);
        } else {
            console.log(`User ${u.email} already exists`);
        }
    }
}

seed()
    .catch(console.error)
    .finally(() => prisma.$disconnect());
