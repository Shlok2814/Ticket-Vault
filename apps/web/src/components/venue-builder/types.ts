import { SeatCategory } from '@ticket-booking/shared';

export type EditorTool =
  | 'select'
  | 'add'
  | 'paint_premium'
  | 'paint_standard'
  | 'paint_economy'
  | 'paint_accessible'
  | 'eraser';

export interface CanvasSeat {
  id: string;
  rowLabel: string;
  seatNumber: number;
  gridRow: number;
  gridCol: number;
  coordX: number;
  coordY: number;
  category: SeatCategory;
  isAccessible: boolean;
  selected?: boolean;
}

export interface HistoryState {
  seats: CanvasSeat[];
}

export type LayoutPreset = 'amphitheater' | 'cinema' | 'auditorium';
