# KantinNow: Dokumentasi Sistem & API (Microservice Architecture)

> [!NOTE]
> Dokumen ini disusun berdasarkan rangkuman dari spesifikasi *KantinNow: Integrated Smart Canteen & Kitchen Display System* serta penambahan usulan *Tech Stack* dan *API Documentation* (Swagger) untuk melengkapi kebutuhan pengembangan arsitektur *microservice*.

## 1. System Context (Konteks Sistem)

**KantinNow** adalah sistem pemesanan makanan terintegrasi yang mendigitalkan seluruh siklus transaksi kantin kampus untuk menyelesaikan permasalahan antrean fisik yang panjang, proses pemesanan/pencatatan manual, dan pemanggilan pesanan yang tidak efektif. 

Sistem ini memiliki 3 komponen utama:
1. **Aplikasi Web berbasis Mobile (Mahasiswa):** Digunakan untuk melihat menu, ketersediaan stok, melakukan pemesanan tanpa antrean fisik (pembayaran lunas di muka/*cashless*), dan menerima notifikasi secara *real-time*.
2. **Kitchen Display System / KDS (Penjual):** Berupa *dashboard* bagi penjual untuk menerima pesanan masuk secara otomatis dan terurut berdasarkan waktu, mengatur/memperbarui status pesanan, serta mengelola ketersediaan menu.
3. **Sistem Notifikasi Real-time:** Memberikan informasi *update* instan kepada mahasiswa dan penjual saat ada pesanan baru atau status pesanan berubah menjadi siap diambil.

## 2. Tech Stack (Rekomendasi Arsitektur Microservice)

Karena dokumen awal belum merincikan teknologi yang digunakan, berikut adalah usulan *Tech Stack* modern yang sangat sesuai untuk kebutuhan arsitektur berbasis layanan (*microservice*) KantinNow:

*   **API Gateway:** **Kong Gateway** atau **Spring Cloud Gateway**. Bertindak sebagai pintu masuk tunggal, *routing*, autentikasi awal, dan *rate limiting*.
*   **Service Backend (Business Logic):**
    *   **Node.js (NestJS / Express)** atau **Golang (Gin / Fiber)**. Keduanya sangat ringan, mendukung *concurrency* tinggi, dan sangat cepat—cocok untuk arsitektur microservice.
*   **Database:**
    *   **PostgreSQL (Relational):** Digunakan untuk menyimpan data inti yang butuh relasi kuat seperti entitas Pengguna (Mahasiswa, Penjual, Admin), Gerai, dan Menu.
    *   **MongoDB (NoSQL):** Opsional untuk menyimpan log riwayat pesanan (transaksi) dalam jumlah besar dan memiliki skema data yang fleksibel (*document-based*).
*   **Caching & In-Memory Data:** **Redis**. Digunakan untuk *caching* data yang sering diakses (seperti *list* menu/stok) agar *response time* cepat, serta untuk menyimpan antrean/sesi pengguna.
*   **Message Broker (Asynchronous Communication):** **RabbitMQ** atau **Apache Kafka**. Sangat vital pada *microservices* untuk menangani komunikasi antar *service*. Contoh: Meneruskan pesan dari *Order Service* ke *Notification Service* tanpa menghalangi proses utama, agar pesanan di KDS masuk secara instan.
*   **Real-time Engine:** **Socket.IO** atau **Firebase Cloud Messaging (FCM)**. Digunakan untuk mengirim notifikasi *push* (CAP-03) ke mahasiswa dan sinkronisasi pesanan ke layar dapur penjual secara *real-time* (CAP-04).
*   **Frontend / UI:**
    *   Mahasiswa: **Next.js** atau **React (sebagai PWA - Progressive Web App)** agar aplikasi bisa diakses ringan layaknya aplikasi *native* di *smartphone*.
    *   KDS / Admin: **Vue.js** atau **React (Vite)** untuk pembuatan *dashboard web* interaktif.
*   **Infrastruktur & Deployment:** **Docker** (untuk kontainerisasi tiap-tiap *service*) dan **Kubernetes** (orkestrasi kontainer agar server *auto-scale* saat jam sibuk/istirahat makan siang kampus).

## 3. Kekurangan / Bagian yang Belum Dikerjakan

Berdasarkan analisis pada dokumen yang diberikan, terdapat beberapa "missing-link" atau arsitektur sistem yang masih kurang, belum dijelaskan, dan harus segera dikerjakan:

1. **Diagram Alur Sistem (Big Scenario) Kosong:** Pada Bab 3 di dokumen sumber, bagian ilustrasi / *flowchart* alur sistem masih belum terisi dan dibiarkan kosong.
2. **Pemetaan Batasan Microservice (Service Boundaries):** Pada Bab 4, kapabilitas sudah disebutkan (CAP-01 hingga CAP-07), namun **belum ada pembagian wewenang microservice yang jelas**. Harus ada pendefinisian spesifik, misal membaginya menjadi: *User Service*, *Menu Service*, *Order Service*, *Payment Service*, dan *Notification Service*.
3. **Desain Integrasi Payment Gateway:** Meskipun sistem mengklaim menggunakan sistem *cashless* yang dibayar lunas di muka (CAP-02), belum ditentukan vendor *Payment Gateway* yang akan dipakai (seperti Midtrans, Xendit, atau Duitku) dan bagaimana mekanisme *callback/webhook* untuk memverifikasi pembayaran.
4. **Skema Autentikasi & Otorisasi:** Belum ada penjelasan mekanisme *login*. Untuk arsitektur *microservice*, sistem sangat membutuhkan implementasi standar **OAuth2** atau **JSON Web Token (JWT)** untuk mengelola *session* Mahasiswa, Penjual, dan Admin secara aman.
5. **Database Schema / ERD (Entity Relationship Diagram):** Desain relasi tabel antar entitas (Menu, Pesanan, Item Pemesanan, Transaksi) sama sekali belum dirancang pada tahap ini.

---

## 4. API Documentation (Swagger / OpenAPI)

Di bawah ini adalah rancangan spesifikasi **Swagger (OpenAPI 3.0)** untuk beberapa kapabilitas *core* API yang harus ada pada sistem microservice KantinNow. 

> [!TIP]
> Anda dapat menyalin *code block* YAML di bawah ini dan menempelkannya ke [Swagger Editor](https://editor.swagger.io/) untuk melihat pratinjau *User Interface* (UI) dokumentasi secara interaktif, atau menyimpannya sebagai file `swagger.yaml` untuk kemudian diimpor langsung ke aplikasi **Postman**.

```yaml
openapi: 3.0.0
info:
  title: KantinNow API - Microservices
  description: Dokumentasi API untuk sistem pemesanan makanan KantinNow (Menu, Order, KDS)
  version: 1.0.0
servers:
  - url: http://localhost:8080/api/v1
    description: API Gateway Local Environment

tags:
  - name: Menu Service
    description: Manajemen Menu dan Stok (CAP-01, CAP-05)
  - name: Order Service
    description: Manajemen Pemesanan dan Transaksi (CAP-02)
  - name: KDS Service
    description: Kitchen Display System dan Status Pemesanan (CAP-03, CAP-04, CAP-05)

paths:
  /menus:
    get:
      summary: Lihat Menu & Ketersediaan Stok (CAP-01)
      tags: [Menu Service]
      parameters:
        - in: query
          name: outletId
          schema:
            type: string
          description: Filter data menu berdasarkan ID gerai/penjual tertentu.
      responses:
        '200':
          description: Berhasil mengambil daftar menu
          content:
            application/json:
              schema:
                type: array
                items:
                  $ref: '#/components/schemas/Menu'
  
  /orders:
    post:
      summary: Buat Pesanan Baru (CAP-02)
      tags: [Order Service]
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/CreateOrderRequest'
      responses:
        '201':
          description: Pesanan berhasil dibuat, sistem akan mengembalikan URL untuk proses pembayaran (Payment Gateway).
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/OrderResponse'
  
  /orders/{orderId}/status:
    get:
      summary: Pantau Status Pesanan (CAP-03)
      tags: [KDS Service]
      parameters:
        - in: path
          name: orderId
          required: true
          schema:
            type: string
      responses:
        '200':
          description: Detail status terkini dari pesanan (secara polling atau fallback)
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/OrderStatus'
                
    patch:
      summary: Update Status Pesanan oleh Penjual / KDS (CAP-05)
      tags: [KDS Service]
      description: Endpoint ini dipanggil oleh KDS saat penjual memproses makanan dari antre -> dimasak -> siap.
      parameters:
        - in: path
          name: orderId
          required: true
          schema:
            type: string
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              properties:
                status:
                  type: string
                  enum: [MENUNGGU_PEMBAYARAN, ANTRE, DIMASAK, SIAP, SELESAI, DITOLAK]
      responses:
        '200':
          description: Status pesanan berhasil diperbarui dan notifikasi dikirimkan ke mahasiswa.

components:
  schemas:
    Menu:
      type: object
      properties:
        id:
          type: string
          example: "MENU-001"
        name:
          type: string
          example: "Nasi Goreng Spesial Brawijaya"
        price:
          type: number
          example: 15000
        stock:
          type: integer
          example: 20
        outletId:
          type: string
          example: "OUTLET-10A"
        isAvailable:
          type: boolean
          example: true

    CreateOrderRequest:
      type: object
      required:
        - studentId
        - items
        - paymentMethod
      properties:
        studentId:
          type: string
          example: "MHS-23515020111"
        paymentMethod:
          type: string
          example: "QRIS_MIDTRANS"
        items:
          type: array
          items:
            type: object
            properties:
              menuId:
                type: string
                example: "MENU-001"
              qty:
                type: integer
                example: 2
              notes:
                type: string
                example: "Tidak pakai sambal, dibungkus ya bu."

    OrderResponse:
      type: object
      properties:
        orderId:
          type: string
          example: "ORD-20260520-001"
        totalAmount:
          type: number
          example: 30000
        paymentUrl:
          type: string
          example: "https://app.sandbox.midtrans.com/snap/v2/vtweb/xxxxx"
        status:
          type: string
          example: "MENUNGGU_PEMBAYARAN"

    OrderStatus:
      type: object
      properties:
        orderId:
          type: string
          example: "ORD-20260520-001"
        status:
          type: string
          example: "DIMASAK"
        updatedAt:
          type: string
          format: date-time
```
