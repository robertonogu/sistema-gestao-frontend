export interface WorkType {
    workTypeId: number;
    parentId: number | null;
    name: string;
    unit: string | null;
    level: number;
    active: boolean;
}

export interface WorkTypeInput {
    name: string;
    parentId: number | null;
    unit?: string | null;
    active?: boolean;
}
