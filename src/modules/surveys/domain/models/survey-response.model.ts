import { DomainException } from '@core/domain/exceptions/domain.exception';

export class SurveyResponseException extends DomainException {
  public readonly errorCode = 'SURVEY_RESPONSE_ERROR';
  constructor(message: string) {
    super(message);
  }
}

export interface AnswerItem {
  readonly questionId: string;
  readonly questionCode: string;
  readonly questionTextSnapshot: string;
  readonly selectedOptionIds?: readonly string[];
  readonly textValue?: string;
}

export interface SurveyResponseProps {
  id: string;
  customerId: string;
  subscriptionId?: string;
  surveyVersionId: string;
  versionNumberSnapshot: number;
  answers: AnswerItem[];
  submittedAt: Date;
}

export class SurveyResponse {
  public readonly id: string;
  public readonly customerId: string;
  public readonly subscriptionId?: string;
  public readonly surveyVersionId: string;
  public readonly versionNumberSnapshot: number;
  private readonly _answers: readonly AnswerItem[];
  public readonly submittedAt: Date;

  constructor(props: SurveyResponseProps) {
    if (!props.customerId) {
      throw new SurveyResponseException('El ID del cliente es obligatorio para registrar la respuesta.');
    }
    if (!props.surveyVersionId) {
      throw new SurveyResponseException('El ID de versión de la encuesta es obligatorio.');
    }
    if (!props.answers || props.answers.length === 0) {
      throw new SurveyResponseException('Debe incluir al menos una respuesta en la encuesta.');
    }

    this.id = props.id;
    this.customerId = props.customerId;
    this.subscriptionId = props.subscriptionId;
    this.surveyVersionId = props.surveyVersionId;
    this.versionNumberSnapshot = props.versionNumberSnapshot;
    this._answers = Object.freeze([...props.answers]);
    this.submittedAt = props.submittedAt;
    Object.freeze(this);
  }

  public get answers(): readonly AnswerItem[] {
    return this._answers;
  }
}
