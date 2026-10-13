import { CustomerPaymentMethod } from '../../models/customer-payment-method.model';

export interface CustomerPaymentMethodRepositoryPort {
  save(method: CustomerPaymentMethod): Promise<void>;
  findById(id: string): Promise<CustomerPaymentMethod | null>;
  findDefaultByCustomerId(customerId: string): Promise<CustomerPaymentMethod | null>;
  findAllByCustomerId(customerId: string): Promise<readonly CustomerPaymentMethod[]>;
}
