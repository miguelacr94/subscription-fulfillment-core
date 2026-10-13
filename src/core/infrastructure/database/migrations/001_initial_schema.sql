-- ============================================================================
-- PROCODE SUSCRIPCIONES - MIGRACIÓN INICIAL POSTGRESQL 16
-- Arquitectura Hexagonal y Monolito Modular
-- Reglas: UNIQUE (subscription_id, period_id) para despachos
--         Idempotencia estricta en webhooks y eventos
-- ============================================================================

-- Extensión para generación de UUIDs nativos
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ----------------------------------------------------------------------------
-- 1. TABLA: customers (Clientes y credenciales)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS customers (
    id VARCHAR(64) PRIMARY KEY,
    email VARCHAR(255) NOT NULL UNIQUE,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    password_hash VARCHAR(255),
    role VARCHAR(32) NOT NULL DEFAULT 'USER',
    
    -- Dirección de envío estructurada
    shipping_street VARCHAR(255),
    shipping_city VARCHAR(100),
    shipping_state VARCHAR(100),
    shipping_postal_code VARCHAR(32),
    shipping_country VARCHAR(100),
    shipping_additional_info TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_customers_email ON customers (email);

-- ----------------------------------------------------------------------------
-- 2. TABLA: plans (Catálogo de planes de suscripción)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS plans (
    id VARCHAR(64) PRIMARY KEY,
    code VARCHAR(64) NOT NULL UNIQUE,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    billing_cycle VARCHAR(32) NOT NULL, -- MONTHLY, QUARTERLY, ANNUAL
    is_prepaid BOOLEAN NOT NULL DEFAULT FALSE,
    total_boxes_per_cycle INT NOT NULL DEFAULT 1,
    price_cents INT NOT NULL,
    currency VARCHAR(3) NOT NULL DEFAULT 'USD',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 3. TABLA: customer_payment_methods (Bóveda de tokens de pago)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS customer_payment_methods (
    id VARCHAR(64) PRIMARY KEY,
    customer_id VARCHAR(64) NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
    provider VARCHAR(64) NOT NULL, -- TRELI, MERCADO_PAGO
    gateway_card_token VARCHAR(255) NOT NULL,
    card_brand VARCHAR(64) NOT NULL,
    last4 VARCHAR(4) NOT NULL,
    exp_month INT NOT NULL,
    exp_year INT NOT NULL,
    is_default BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_cpm_customer ON customer_payment_methods (customer_id);

-- ----------------------------------------------------------------------------
-- 4. TABLA: subscriptions (Contratos de suscripción recurrente)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS subscriptions (
    id VARCHAR(64) PRIMARY KEY,
    customer_id VARCHAR(64) NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
    plan_id VARCHAR(64) NOT NULL REFERENCES plans(id) ON DELETE RESTRICT,
    status VARCHAR(32) NOT NULL, -- ACTIVE, PAUSED, PAST_DUE, CANCELLED, EXPIRED
    current_period_id VARCHAR(32) NOT NULL,
    billing_cycle VARCHAR(32) NOT NULL,
    price_cents INT NOT NULL,
    currency VARCHAR(3) NOT NULL,
    paused_until TIMESTAMPTZ,
    cancelled_at TIMESTAMPTZ,
    cancellation_reason TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_subscriptions_customer ON subscriptions (customer_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_status ON subscriptions (status);

-- ----------------------------------------------------------------------------
-- 5. TABLA: monthly_periods (Calendario de períodos de cajas temáticas)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS monthly_periods (
    code VARCHAR(16) PRIMARY KEY, -- '2026-10', '2026-11'
    theme_title VARCHAR(255) NOT NULL,
    cutoff_date TIMESTAMPTZ NOT NULL,
    shipping_start_date TIMESTAMPTZ NOT NULL,
    shipping_end_date TIMESTAMPTZ NOT NULL,
    is_locked BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 6. TABLA: fulfillment_orders (Despachos y órdenes de bodega)
-- Regla Inviolable: UNIQUE (subscription_id, period_id)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS fulfillment_orders (
    id VARCHAR(64) PRIMARY KEY,
    subscription_id VARCHAR(64) NOT NULL REFERENCES subscriptions(id) ON DELETE RESTRICT,
    customer_id VARCHAR(64) NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
    period_id VARCHAR(16) NOT NULL REFERENCES monthly_periods(code) ON DELETE RESTRICT,
    status VARCHAR(32) NOT NULL, -- SCHEDULED, IN_PREPARATION, DISPATCHED, DELIVERED, RETURNED, CANCELLED
    carrier VARCHAR(100),
    tracking_number VARCHAR(100),
    dispatched_at TIMESTAMPTZ,
    delivered_at TIMESTAMPTZ,
    incident_reason TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    -- Restricción inviolable contra condiciones de carrera y duplicación de envíos
    CONSTRAINT uq_fulfillment_subscription_period UNIQUE (subscription_id, period_id)
);

CREATE INDEX IF NOT EXISTS idx_fulfillment_period_status ON fulfillment_orders (period_id, status);
CREATE INDEX IF NOT EXISTS idx_fulfillment_customer ON fulfillment_orders (customer_id);

-- ----------------------------------------------------------------------------
-- 7. TABLA: payment_orders (Intentos y transacciones de cobro)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS payment_orders (
    id VARCHAR(64) PRIMARY KEY,
    subscription_id VARCHAR(64) NOT NULL REFERENCES subscriptions(id) ON DELETE RESTRICT,
    customer_id VARCHAR(64) NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
    amount_cents INT NOT NULL,
    currency VARCHAR(3) NOT NULL,
    status VARCHAR(32) NOT NULL, -- PENDING, SUCCEEDED, FAILED
    provider VARCHAR(64) NOT NULL,
    external_transaction_id VARCHAR(255),
    idempotency_key VARCHAR(255) NOT NULL UNIQUE,
    error_message TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_payment_orders_sub ON payment_orders (subscription_id);
CREATE INDEX IF NOT EXISTS idx_payment_orders_idempotency ON payment_orders (idempotency_key);

-- ----------------------------------------------------------------------------
-- 8. TABLA: webhook_events (Registro de idempotencia para webhooks de pasarelas)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS webhook_events (
    id VARCHAR(64) PRIMARY KEY,
    event_id VARCHAR(255) NOT NULL UNIQUE,
    provider VARCHAR(64) NOT NULL,
    payload JSONB NOT NULL,
    processed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_webhook_event_id ON webhook_events (event_id);

-- ----------------------------------------------------------------------------
-- 9. TABLAS: surveys (Encuestas versionadas y respuestas inmutables)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS survey_versions (
    id VARCHAR(64) PRIMARY KEY,
    version_number INT NOT NULL UNIQUE,
    title VARCHAR(255) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS survey_questions (
    id VARCHAR(64) PRIMARY KEY,
    survey_version_id VARCHAR(64) NOT NULL REFERENCES survey_versions(id) ON DELETE CASCADE,
    code VARCHAR(64) NOT NULL,
    text VARCHAR(500) NOT NULL,
    question_type VARCHAR(32) NOT NULL,
    options JSONB,
    order_index INT NOT NULL,
    is_required BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS survey_responses (
    id VARCHAR(64) PRIMARY KEY,
    customer_id VARCHAR(64) NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
    subscription_id VARCHAR(64) REFERENCES subscriptions(id) ON DELETE SET NULL,
    survey_version_id VARCHAR(64) NOT NULL REFERENCES survey_versions(id) ON DELETE RESTRICT,
    version_number_snapshot INT NOT NULL,
    answers_snapshot JSONB NOT NULL,
    submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_survey_responses_customer ON survey_responses (customer_id);
