---
name: analytics-data-quality
description: >-
  Designs metrics, ensures data quality for churn/retention/conversion, and maintains
  immutable historical interpretation of dynamic versioned customer surveys.
---

# Analytics & Data Quality for Versioned Surveys

## Propósito
Diseñar y proteger el modelo de analítica comercial de la plataforma (tasas de conversión, retención de suscriptores, churn, personalización de productos), garantizando que las respuestas de encuestas dinámicas versionadas preserven su valor semántico e histórico inmutable en el tiempo.

## Cuándo Utilizar Este Skill
- Al diseñar las entidades de encuestas (`Survey`, `SurveyVersion`, `Question`, `SurveyResponse`).
- Al diseñar queries de métricas comerciales de suscripción y despacho.
- Al modificar o agregar nuevas preguntas en las encuestas de onboarding de clientes.

## Pasos Concretos de Ejecución
1. **Modelar Encuestas con Versionado Inmutable:**
   - La estructura de preguntas pertenece a una `SurveyVersion` inmutable.
   - Cuando se modifica una pregunta o sus opciones, se publica una nueva versión (`version: 2`).
   - Las respuestas de los clientes (`SurveyResponse`) se asocian estrictamente al `question_id` y `survey_version_id` en el momento en que se respondieron.
2. **Definir Métricas Comerciales Estandarizadas:**
   - **MRR (Monthly Recurring Revenue):** Suma del valor mensualizado de todas las suscripciones en estado `ACTIVE`.
   - **Churn Rate:** Suscripciones canceladas en el período $T$ dividido por suscripciones activas al inicio de $T$.
   - **Retention Rate:** Suscripciones que renuevan consecutivamente.
3. **Optimización de Consultas Analíticas:**
   - Evitar consultas pesadas de agregación analítica directamente sobre las tablas operacionales en transacciones críticas de checkout.
   - Utilizar vistas materializadas o réplicas de solo lectura para reportes ejecutivos.

## Restricciones y Errores a Evitar
- **ESTRICTAMENTE PROHIBIDO:** Modificar in-place el texto de una pregunta existente si ya tiene respuestas históricas asociadas; esto distorsionaría la interpretación histórica de las preferencias del cliente.
- No ejecutar consultas `COUNT(*)` o agrupaciones pesadas sin índices en las tablas de pagos durante el flujo transaccional de cobros.

## Checklist de Calidad
- [ ] Las encuestas almacenan snapshots de la versión activa en el momento de respuesta.
- [ ] Las fórmulas de métricas (MRR, Churn) están documentadas y libres de ambigüedad.
- [ ] Las consultas de analítica no bloquean tablas transaccionales de suscripción o pago.

## Criterios Verificables de Finalización
- Pruebas que validen que al cambiar de versión una encuesta, las respuestas de versiones anteriores permanecen inmutables y recuperables con su significado original intacto.
