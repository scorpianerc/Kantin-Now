const express = require('express');
const cors = require('cors');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const standRoutes = require('./routes/stands');

const app = express();
const PORT = process.env.PORT || 5003;

// ========================
// MIDDLEWARE
// ========================
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// ========================
// SWAGGER API DOCS
// ========================
const swaggerJsdoc = require('swagger-jsdoc');
const swaggerUi = require('swagger-ui-express');

const swaggerSpec = swaggerJsdoc({
    definition: {
        openapi: '3.0.0',
        info: {
            title: 'KantinNow — Auth Service API',
            version: '1.0.0',
            description: 'API untuk autentikasi, manajemen user, dan CRUD stand pada sistem KantinNow.',
        },
        servers: [{ url: `http://localhost:${PORT}` }],
        components: {
            securitySchemes: {
                bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' }
            }
        }
    },
    apis: ['./routes/*.js'],
});

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
    customCss: '.swagger-ui .topbar { display: none }',
    customSiteTitle: 'KantinNow Auth API Docs'
}));

// ========================
// ROUTES
// ========================
app.use('/auth', authRoutes);
app.use('/stands', standRoutes);

// Health Check
app.get('/health', (req, res) => {
    res.status(200).json({ status: 'OK', service: 'Auth Service', docs: `/api-docs` });
});

app.listen(PORT, () => {
    console.log(`Auth Service running on port ${PORT}`);
    console.log(`Swagger docs: http://localhost:${PORT}/api-docs`);
});
