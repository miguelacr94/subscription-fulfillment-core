import { SurveyVersion } from '../../models/survey-version.model';
import { SurveyResponse } from '../../models/survey-response.model';

export interface SurveyRepositoryPort {
  findActiveVersion(): Promise<SurveyVersion | null>;
  findVersionById(id: string): Promise<SurveyVersion | null>;
  saveVersion(version: SurveyVersion): Promise<void>;
  saveResponse(response: SurveyResponse): Promise<void>;
  findResponsesByCustomer(customerId: string): Promise<readonly SurveyResponse[]>;
}
