# Matriz de Roles y Responsabilidades (RACI)

Esta matriz clarifica quién es Responsable (R), Aprobador/Accountable (A), Consultado (C) e Informado (I) para cada actividad del ciclo de vida del desarrollo.

---

## 1. Tabla RACI por Actividad

| Actividad / Entrega | Orchestrator | BA | Architect | Backend | DB Eng | Payments | Subscriptions/Fulfillment | QA | Security | DevOps | Reviewer | Analytics |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Definición de Historias y Criterios** | A | **R** | C | I | I | C | C | C | I | I | I | C |
| **Diseño Hexagonal y Puertos** | A | I | **R** | C | C | C | C | I | C | I | C | I |
| **Modelado Relacional y Migraciones** | A | I | C | I | **R** | I | C | C | I | I | C | C |
| **Implementación Casos de Uso** | A | I | C | **R** | C | C | C | I | I | I | I | I |
| **Adaptadores Treli / Mercado Pago** | A | I | C | I | I | **R** | I | C | C | I | I | I |
| **Lógica Asignación de Cajas / Mes** | A | C | C | I | C | I | **R** | C | I | I | I | I |
| **Estrategia y Ejecución de Tests** | A | I | I | C | C | C | C | **R** | I | I | C | I |
| **Auditoría de Seguridad y Webhooks** | A | I | C | I | I | C | I | I | **R** | C | C | I |
| **Docker, CI/CD y Monitoreo** | A | I | C | I | I | I | I | I | C | **R** | I | I |
| **Revisión de Código Pre-Merge** | A | I | I | I | I | I | I | C | C | I | **R** | I |
| **Encuestas Dinámicas y Métricas** | A | C | I | I | C | I | I | I | I | I | I | **R** |

- **R (Responsible):** El rol que ejecuta la tarea.
- **A (Accountable):** El rol con la autoridad final y rendición de cuentas (Tech Lead / Orchestrator).
- **C (Consulted):** El rol que aporta información técnica o de negocio indispensable.
- **I (Informed):** El rol que debe ser notificado tras la finalización.
