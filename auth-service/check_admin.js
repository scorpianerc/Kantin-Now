const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkAndFixAdmin() {
    let user = await prisma.user.findUnique({ where: { email: 'admin@kantinnow.com' } });
    if (!user) {
        console.log("Admin tidak ditemukan!");
        return;
    }
    console.log("Admin sebelum:", { email: user.email, role: user.role, isActive: user.isActive });
    
    // Ganti password ke password123
    const salt = await bcrypt.genSalt(10);
    const password = await bcrypt.hash('password123', salt);
    
    user = await prisma.user.update({
        where: { email: 'admin@kantinnow.com' },
        data: { password: password, isActive: true } // make sure active
    });
    console.log("Admin setelah diperbarui!");
}

checkAndFixAdmin().finally(() => prisma.$disconnect());
