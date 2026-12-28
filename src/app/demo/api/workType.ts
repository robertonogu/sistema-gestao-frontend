export interface WorkType {
    workTypeId: number;
    parentId: number | null;
    name: string;
    active: boolean;
}

export interface WorkTypeInput {
    name: string;
    parentId: number | null;
    active?: boolean;
}
