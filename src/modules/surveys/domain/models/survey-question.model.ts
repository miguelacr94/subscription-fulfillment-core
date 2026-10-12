export enum QuestionType {
  SINGLE_CHOICE = 'SINGLE_CHOICE',
  MULTIPLE_CHOICE = 'MULTIPLE_CHOICE',
  TEXT = 'TEXT',
  SCALE_1_TO_5 = 'SCALE_1_TO_5',
}

export interface QuestionOption {
  readonly id: string;
  readonly label: string;
  readonly value: string;
}

export interface SurveyQuestionProps {
  id: string;
  surveyVersionId: string;
  code: string;
  text: string;
  type: QuestionType;
  options: readonly QuestionOption[];
  isRequired: boolean;
  orderIndex: number;
}

export class SurveyQuestion {
  public readonly id: string;
  public readonly surveyVersionId: string;
  public readonly code: string;
  public readonly text: string;
  public readonly type: QuestionType;
  public readonly options: readonly QuestionOption[];
  public readonly isRequired: boolean;
  public readonly orderIndex: number;

  constructor(props: SurveyQuestionProps) {
    this.id = props.id;
    this.surveyVersionId = props.surveyVersionId;
    this.code = props.code;
    this.text = props.text;
    this.type = props.type;
    this.options = Object.freeze([...props.options]);
    this.isRequired = props.isRequired;
    this.orderIndex = props.orderIndex;
    Object.freeze(this);
  }
}
