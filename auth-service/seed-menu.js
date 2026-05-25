const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');
require('dotenv').config();

const prisma = new PrismaClient();

async function main() {
    console.log('Menyiapkan data dummy (Penjual & Menu)...');

    // 1. Buat Penjual Dummy
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash('penjual123', salt);

    const penjual = await prisma.user.upsert({
        where: { email: 'warung.budi@kantinnow.com' },
        update: {},
        create: {
            name: 'Warung Pak Budi',
            email: 'warung.budi@kantinnow.com',
            password: hashedPassword,
            role: 'PENJUAL',
            isActive: true // Langsung diaktifkan agar bisa jualan
        }
    });
    console.log('✓ Penjual dibuat: Warung Pak Budi (warung.budi@kantinnow.com / penjual123)');

    // 2. Buat Menu Dummy untuk Warung Pak Budi
    const dummyMenus = [
        {
            name: 'Nasi Goreng Spesial',
            description: 'Nasi goreng dengan telur, ayam suwir, dan kerupuk',
            price: 20000,
            category: 'Makanan',
            sellerId: penjual.id
        },
        {
            name: 'Mie Ayam Pangsit',
            description: 'Mie ayam khas wonogiri dengan pangsit basah',
            price: 15000,
            category: 'Makanan',
            sellerId: penjual.id
        },
        {
            name: 'Es Teh Manis',
            description: 'Es teh manis segar ukuran jumbo',
            price: 5000,
            category: 'Minuman',
            sellerId: penjual.id
        },
        {
            name: 'Ayam Geprek Sambal Matah',
            description: 'Ayam geprek renyah pedas nampol',
            price: 22000,
            category: 'Makanan',
            sellerId: penjual.id
        }
    ];

    let menuCount = 0;
    for (const menu of dummyMenus) {
        // Hindari duplikasi jika sudah di-seed sebelumnya
        const exists = await prisma.menu.findFirst({ where: { name: menu.name, sellerId: penjual.id } });
        if (!exists) {
            await prisma.menu.create({ data: menu });
            menuCount++;
        }
    }

    console.log(`✓ ${menuCount} menu berhasil ditambahkan ke Warung Pak Budi.`);
    console.log('Selesai!');
}

main()
    .catch(e => { console.error(e); process.exit(1); })
    .finally(() => prisma.$disconnect());
