import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { HealthModule } from './modules/health/health.module';
import { AuthModule } from './modules/auth/auth.module';
import { AdminModule } from './modules/admin/admin.module';
import { QueriesModule } from './modules/queries/queries.module';
import { SubscriptionsModule } from './modules/subscriptions/subscriptions.module';
import { CustomersModule } from './modules/customers/customers.module';
import { FulfillmentModule } from './modules/fulfillment/fulfillment.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', '.env.example'],
    }),
    HealthModule,
    AuthModule,
    AdminModule,
    QueriesModule,
    SubscriptionsModule,
    CustomersModule,
    FulfillmentModule,
  ],
})
export class AppModule {}
