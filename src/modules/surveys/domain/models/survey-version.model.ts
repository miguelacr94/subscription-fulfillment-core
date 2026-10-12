import { SurveyQuestion } from './survey-question.model';
import { DomainException } from '@core/domain/exceptions/domain.exception';

export class SurveyValidationException extends DomainException {
  public readonly errorCode = 'SURVEY_VALIDATION_ERROR';
  constructor(message: string) {
    super(message);
  }
}

export interface SurveyVersionProps {
  id: string;
  versionNumber: number;
  title: string;
  description: string;
  isActive: boolean;
  questions: SurveyQuestion[];
  publishedAt: Date;
}

export class SurveyVersion {
  public readonly id: string;
  public readonly versionNumber: number;
  public readonly title: string;
  public readonly description: string;
  public readonly isActive: boolean;
  private readonly _questions: SurveyQuestion[];
  public readonly publishedAt: Date;

  constructor(props: SurveyVersionProps) {
    if (props.versionNumber < 1) {
      throw new SurveyValidationException('El número de versión de la encuesta debe ser mayor o igual a 1.');
    }
    this.id = props.id;
    this.versionNumber = props.versionNumber;
    this.title = props.title;
    this.description = props.description;
    this.isActive = props.isActive;
    this._questions = [...props.questions].sort((a, b) => a.orderIndex - b.orderIndex);
    this.publishedAt = props.publishedAt;
    Object.freeze(this);
  }

  public get questions(): readonly SurveyQuestion[] {
    return Object.freeze([...this._questions]);
  }

  public findQuestionById(questionId: string): SurveyQuestion | undefined {
    return this._questions.find((q) => q.id === questionId);
  }
}
