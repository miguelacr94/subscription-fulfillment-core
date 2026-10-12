# Protocolo de Coordinación y Comunicación Entre Agentes

Este documento establece el proceso operativo paso a paso que deben seguir los agentes de IA para ejecutar cualquier tarea del backlog sin generar conflictos, regresiones ni divergencias arquitectónicas.

---

## 1. Flujo de Trabajo Secuencial (Pipeline de 10 Pasos)

```mermaid
sequenceDiagram
    autonumber
    actor User as Usuario / PO
    participant Orch as @project-orchestrator
    participant BA as @business-analyst
    participant Arch as @software-architect
    participant Dev as Especialista Técnico
    participant QA as @qa-test-engineer
    participant Sec as @security-engineer
    participant Rev as @code-reviewer

    User->>Orch: Solicita funcionalidad / Sprint
    Orch->>BA: Selecciona tarea y solicita refinamiento
    BA->>BA: Define criterios de aceptación (Gherkin)
    BA-->>Orch: Criterios validados
    Orch->>Arch: Solicita diseño de límites y puertos
    Arch->>Arch: Define interfaces y ADR
    Arch-->>Orch: Contratos aprobados
    Orch->>Dev: Asigna implementación acotada
    Dev->>Dev: Implementa código y tests unitarios
    Dev-->>QA: Entrega código para pruebas
    QA->>QA: Ejecuta suite, concurrencia y edge cases
    QA-->>Sec: Reporte verde de QA
    Sec->>Sec: Auditoría de seguridad y webhooks
    Sec-->>Rev: Visto bueno de seguridad
    Rev->>Rev: Inspección independiente de diff
    alt Hallazgo bloqueante
        Rev-->>Dev: Solicita correcciones
    else Aprobado
        Rev-->>Orch: Veredicto APROBADO
        Orch->>Orch: Integra cambio y actualiza backlog/roadmap
        Orch-->>User: Tarea entregada con evidencia
    end
```

---

## 2. Reglas de Concurrencia y Bloqueo de Archivos

Para prevenir que múltiples agentes editen simultáneamente los mismos archivos y provoquen inconsistencias:

1. **Ownership Exclusivo por Tarea:**
   - Solo un agente técnico puede modificar un módulo específico en un momento dado.
   - Si una tarea requiere cambios en base de datos y backend, el `@database-engineer` completa primero la migración y los contratos de persistencia, y posteriormente el `@backend-engineer` implementa los casos de uso.
2. **Inmutabilidad de Contratos Compartidos:**
   - Ningún agente puede modificar un archivo en `src/core/` o `domain/ports/` sin previa autorización formal del `@software-architect`.
3. **Control de Cambios:**
   - Cada entrega debe acompañarse de la lista exacta de archivos creados o editados.

---

## 3. Protocolo de Escalamiento ante Bloqueos
Si un agente encuentra:
- Falta de información comercial -> Detiene el código, registra en `pending-decisions.md` y notifica al `@business-analyst`.
- Falla en el entorno local (dependencia no instalable) -> Documenta explícitamente en el informe qué no pudo correr y eleva al `@devops-sre-engineer`.
- Conflicto de diseño técnico -> Eleva al `@software-architect` para emisión de ADR.
