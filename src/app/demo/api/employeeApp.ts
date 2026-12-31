import { WorkLogSubmissionStatus } from './workLogSubmission';

export type DayState = 'REGISTERED' | 'TO_REVIEW' | 'MISSING' | 'HOLIDAY' | 'WEEKEND' | 'ABSENCE' | 'TODAY';

export interface HomeDay {
    date: string;
    state: DayState;
    recordStatus: WorkLogSubmissionStatus | null;
    hours: number;
    today: boolean;
}

export interface HomeRecord {
    date: string;
    hours: number;
    status: WorkLogSubmissionStatus;
    rejectionReason: string | null;
    constructionNames: string[];
    editable: boolean;
    workDayId: number | null;
}

export interface MyHome {
    today: string;
    todayRegistered: boolean;
    missingDays: number;
    lastSevenDays: HomeDay[];
    recentRecords: HomeRecord[];
}

export interface WorkDayLine {
    workLogSubmissionId?: number;
    constructionId: number;
    constructionName: string;
    workTypeId: number | null;
    workTypePath: string | null;
    unit: string | null;
    quantity: number | null;
    budgetItemId: number | null;
    budgetItemName: string | null;
    suggestedBudgetItemId: number | null;
    minutes: number;
    description: string | null;
}

export interface WorkDay {
    workDayId: number;
    employeeId: number;
    employeeName: string;
    date: string;
    startTime: string;
    endTime: string;
    lunchMinutes: number;
    totalMinutes: number;
    distributedMinutes: number;
    note: string | null;
    status: WorkLogSubmissionStatus;
    rejectionReason: string | null;
    editable: boolean;
    createdAt: string;
    lines: WorkDayLine[];
}

export interface WorkDayInput {
    date: string;
    startTime: string;
    endTime: string;
    lunchMinutes: number;
    note: string | null;
    lines: { constructionId: number; workTypeId: number; minutes: number; quantity: number | null; description: string | null }[];
}

export type RequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface VacationBucket {
    originYear: number;
    total: number;
    used: number;
    reserved: number;
    remaining: number;
    deadline: string;
    daysToDeadline: number;
    markDeadline: string | null;
    markOverdue: boolean;
    lostDays: number;
}

export interface VacationCompliance {
    employeeId: number;
    employeeName: string;
    year: number;
    unmarkedDays: number;
    markDeadline: string;
    markOverdue: boolean;
    carriedOverFromYear: number;
    carriedOverRemaining: number;
    carriedOverDeadline: string;
    lostDays: number;
}

export interface VacationRequest {
    vacationRequestId: number;
    employeeId: number;
    employeeName: string;
    initialDate: string;
    finalDate: string;
    workingDays: number;
    carriedOverDays: number;
    currentDays: number;
    description: string;
    status: RequestStatus;
    rejectionReason: string | null;
    createdAt: string;
}

export interface MyVacation {
    year: number;
    totalToSchedule: number;
    carriedOver: VacationBucket | null;
    current: VacationBucket;
    requests: VacationRequest[];
}

export interface VacationPreview {
    workingDays: number;
    carriedOverDays: number;
    currentDays: number;
    description: string;
}

export type AbsenceKind = 'VACATION' | 'JUSTIFIED_ABSENCE' | 'UNJUSTIFIED_ABSENCE' | 'SICK_LEAVE' | 'UNPAID_LEAVE'
    | 'BEREAVEMENT' | 'MARRIAGE' | 'CHILDBIRTH' | 'WORK_ACCIDENT';

export type AbsenceReportStatus = 'TO_JUSTIFY' | 'JUSTIFIED' | 'UNJUSTIFIED';

export interface AbsenceReport {
    absenceReportId: number;
    employeeId: number;
    employeeName: string;
    absenceType: AbsenceKind;
    initialDate: string;
    finalDate: string;
    workingDays: number;
    attachmentUrl: string | null;
    status: AbsenceReportStatus;
    createdAt: string;
    reviewedAt: string | null;
}

export type MaterialStatus = 'PENDING' | 'ORDERED' | 'DELIVERED' | 'REJECTED';
export type MaterialNeededBy = 'TODAY' | 'TOMORROW' | 'THIS_WEEK' | 'DATE';
export type DeliveryPlace = 'CONSTRUCTION' | 'WAREHOUSE';

export interface MaterialLine {
    materialRequestLineId: number;
    name: string;
    unit: string | null;
    quantity: number;
    status: MaterialStatus;
    rejectionReason: string | null;
    deliveryPlace: DeliveryPlace | null;
    deliveredDate: string | null;
}

export interface MaterialRequest {
    materialRequestId: number;
    employeeId: number;
    employeeName: string;
    constructionId: number;
    constructionName: string;
    neededBy: MaterialNeededBy;
    neededDate: string;
    note: string | null;
    photoUrl: string | null;
    status: MaterialStatus;
    createdAt: string;
    lines: MaterialLine[];
}

export interface MaterialRequestInput {
    constructionId: number;
    neededBy: MaterialNeededBy;
    neededDate: Date | null;
    note: string | null;
    lines: { name: string; quantity: number }[];
}

export interface RequestCounts {
  days: number;
  vacations: number;
  reports: number;
  materials: number;
}

export interface RequestHistoryItem {
  type: 'DAY' | 'VACATION' | 'ABSENCE' | 'MATERIAL';
  id: number;
  employeeId: number;
  employeeName: string;
  summary: string;
  detail: string | null;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  statusLabel: string;
  reason: string | null;
  createdAt: string;
  reviewedAt: string | null;
}
