import { Injectable, Logger } from '@nestjs/common';
import { MessageBrokerPort } from '@core/domain/ports/outbound/message-broker.port';

@Injectable()
export class RabbitMQMessageBrokerAdapter implements MessageBrokerPort {
  private readonly logger = new Logger(RabbitMQMessageBrokerAdapter.name);
  private readonly handlers: Map<string, Array<(msg: unknown) => Promise<void>>> = new Map();
  private readonly publishedHistory: Array<{ queue: string; message: unknown }> = [];

  public async publish<T>(topicOrQueue: string, message: T): Promise<void> {
    this.logger.log(`[RabbitMQ Publish] Queue: "${topicOrQueue}" - Payload: ${JSON.stringify(message)}`);
    this.publishedHistory.push({ queue: topicOrQueue, message });

    // Enviar a los consumidores registrados (desacoplamiento asíncrono)
    const queueHandlers = this.handlers.get(topicOrQueue) || [];
    for (const handler of queueHandlers) {
      setImmediate(async () => {
        try {
          await handler(message);
        } catch (err) {
          this.logger.error(`Error procesando mensaje en cola "${topicOrQueue}":`, err);
        }
      });
    }
  }

  public async subscribe<T>(topicOrQueue: string, handler: (message: T) => Promise<void>): Promise<void> {
    this.logger.log(`[RabbitMQ Subscribe] Consumer registrado para la cola "${topicOrQueue}"`);
    const current = this.handlers.get(topicOrQueue) || [];
    current.push(handler as (msg: unknown) => Promise<void>);
    this.handlers.set(topicOrQueue, current);
  }

  public getHistory(): readonly { queue: string; message: unknown }[] {
    return Object.freeze([...this.publishedHistory]);
  }

  public clearHistory(): void {
    this.publishedHistory.length = 0;
  }
}
