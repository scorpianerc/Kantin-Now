const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');
require('dotenv').config();

const prisma = new PrismaClient();

async function main() {
    console.log('Seeding admin user...');

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash('admin123', salt);

    const admin = await prisma.user.upsert({
        where: { email: 'admin@kantinnow.com' },
        update: {},
        create: {
            name: 'Admin KantinNow',
            email: 'admin@kantinnow.com',
            password: hashedPassword,
            role: 'ADMIN',
            isActive: true
        }
    });

    console.log('Admin user created:', admin.email);
    console.log('Login: admin@kantinnow.com / admin123');
}

main()
    .catch(e => { console.error(e); process.exit(1); })
    .finally(() => prisma.$disconnect());
