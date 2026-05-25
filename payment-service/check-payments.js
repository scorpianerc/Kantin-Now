const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log("=== DIAGNOSIS PEMBAYARAN KANTINNOW ===");
  try {
    const latestPayments = await prisma.payment.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      include: { order: true }
    });

    console.log(`Ditemukan ${latestPayments.length} transaksi terakhir:\n`);
    
    latestPayments.forEach((p, idx) => {
      console.log(`[${idx + 1}] Order ID: ${p.orderId}`);
      console.log(`    Midtrans Order ID: ${p.midtransOrderId}`);
      console.log(`    Amount: Rp ${p.amount.toLocaleString('id-ID')}`);
      console.log(`    Snap Token: ${p.snapToken ? p.snapToken : 'KOSONG/NULL'}`);
      console.log(`    Status Pembayaran: ${p.status}`);
      console.log(`    Order Status: ${p.order ? p.order.status : 'N/A'}`);
      console.log(`    Dibuat Pada: ${p.createdAt}`);
      console.log("-----------------------------------------");
    });
  } catch (error) {
    console.error("Gagal melakukan diagnosa database:", error);
  } finally {
    await prisma.$disconnect();
  }
}

main();
