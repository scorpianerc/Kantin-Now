const midtransClient = require('midtrans-client');
require('dotenv').config();

console.log("=== PENGUJIAN API MIDTRANS ===");
console.log("SERVER KEY:", process.env.MIDTRANS_SERVER_KEY ? `${process.env.MIDTRANS_SERVER_KEY.slice(0, 15)}...` : "TIDAK ADA");
console.log("CLIENT KEY:", process.env.MIDTRANS_CLIENT_KEY ? `${process.env.MIDTRANS_CLIENT_KEY.slice(0, 15)}...` : "TIDAK ADA");

const isProd = false; // Force Sandbox untuk pengujian key baru
console.log("DETEKSI LINGKUNGAN:", isProd ? "PRODUCTION" : "SANDBOX");

const snap = new midtransClient.Snap({
    isProduction: isProd,
    serverKey: process.env.MIDTRANS_SERVER_KEY,
    clientKey: process.env.MIDTRANS_CLIENT_KEY
});

async function runTest() {
  const parameter = {
      transaction_details: {
          order_id: `TEST-${Date.now()}`,
          gross_amount: 15000
      },
      customer_details: {
          first_name: "Test User"
      }
  };

  try {
    console.log("Menghubungi Midtrans API...");
    const transaction = await snap.createTransaction(parameter);
    console.log("Koneksi SUKSES!");
    console.log("Snap Token:", transaction.token);
    console.log("Redirect URL:", transaction.redirect_url);
  } catch (error) {
    console.error("\n=== KONEKSI GAGAL! ===");
    console.error("Pesan Eror:", error.message);
    if (error.ApiResponse) {
      console.error("HTTP Status Code:", error.httpStatusCode);
      console.error("Response Body:", JSON.stringify(error.ApiResponse, null, 2));
    } else {
      console.error("Detail Eror:", error);
    }
  }
}

runTest();
