export enum VerticalType {
  THRIFT_CLOTHES = 'THRIFT_CLOTHES',
  MOTOR_PARTS = 'MOTOR_PARTS',
}

export const VERTICAL_TYPE_LABELS: Record<VerticalType, string> = {
  [VerticalType.THRIFT_CLOTHES]: 'Thrift Clothes',
  [VerticalType.MOTOR_PARTS]: 'Motor Parts',
};
