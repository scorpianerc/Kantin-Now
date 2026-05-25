const express = require('express');
const cors = require('cors');
const amqp = require('amqplib');
require('dotenv').config();

const { userContext } = require('./middleware/userContext');
const menuRoutes = require('./routes/menu');
const orderRoutes = require('./routes/orders');
const { setChannel } = require('./routes/orders');

const app = express();
const PORT = process.env.PORT || 5001;
const RABBITMQ_URL = process.env.RABBITMQ_URL || 'amqp://localhost';

// ========================
// MIDDLEWARE
// ========================
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(userContext);

// ========================
// SWAGGER API DOCS
// ========================
const swaggerJsdoc = require('swagger-jsdoc');
const swaggerUi = require('swagger-ui-express');

const swaggerSpec = swaggerJsdoc({
    definition: {
        openapi: '3.0.0',
        info: {
            title: 'KantinNow — Order Service API',
            version: '1.0.0',
            description: 'API untuk manajemen menu dan pesanan pada sistem KantinNow.',
        },
        servers: [{ url: `http://localhost:${PORT}` }],
        components: {
            parameters: {
                UserIdHeader: { name: 'X-User-Id', in: 'header', required: true, schema: { type: 'string' } },
                UserRoleHeader: { name: 'X-User-Role', in: 'header', required: true, schema: { type: 'string' } },
                UserNameHeader: { name: 'X-User-Name', in: 'header', required: true, schema: { type: 'string' } }
            }
        }
    },
    apis: ['./routes/*.js'],
});

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
    customCss: '.swagger-ui .topbar { display: none }',
    customSiteTitle: 'KantinNow Order API Docs'
}));

// ========================
// ROUTES
// ========================
app.use('/menu', menuRoutes);
app.use('/orders', orderRoutes);

// Health Check
app.get('/health', (req, res) => {
    res.status(200).json({ status: 'OK', service: 'Order Service', docs: `/api-docs` });
});

// ========================
// RABBITMQ CONNECTION
// ========================
async function connectRabbitMQ() {
    try {
        const connection = await amqp.connect(RABBITMQ_URL);
        const channel = await connection.createChannel();
        await channel.assertQueue('PAYMENT_SUCCESS', { durable: true });
        await channel.assertQueue('ORDER_NOTIFICATIONS', { durable: true });

        // Inject channel ke orders routes untuk publish events
        setChannel(channel);

        // Consume: Payment berhasil → Update status pesanan ke PAID
        channel.consume('PAYMENT_SUCCESS', async (msg) => {
            if (msg) {
                try {
                    const { orderId } = JSON.parse(msg.content.toString());
                    const { PrismaClient } = require('@prisma/client');
                    const prisma = new PrismaClient();
                    await prisma.order.update({
                        where: { id: orderId },
                        data: { status: 'PAID' }
                    });
                    console.log(`Order ${orderId} status updated to PAID via RabbitMQ`);
                    channel.ack(msg);
                } catch (error) {
                    console.error('Error processing PAYMENT_SUCCESS:', error);
                    channel.nack(msg);
                }
            }
        });

        console.log('RabbitMQ connected: Listening on PAYMENT_SUCCESS, Publishing to ORDER_NOTIFICATIONS');
    } catch (error) {
        console.error('RabbitMQ connection failed:', error.message);
        console.log('Retrying RabbitMQ connection in 5 seconds...');
        setTimeout(connectRabbitMQ, 5000);
    }
}

// ========================
// START SERVER
// ========================
app.listen(PORT, () => {
    console.log(`Order Service running on port ${PORT}`);
    console.log(`Swagger docs: http://localhost:${PORT}/api-docs`);
    connectRabbitMQ();
});
