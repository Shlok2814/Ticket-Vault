import { SeatCategory } from '@ticket-booking/shared';
import { CanvasSeat } from './types';

export function autoLabelSeats(seats: CanvasSeat[]): CanvasSeat[] {
  if (seats.length === 0) return [];

  const rowTolerance = 24;
  const sortedByY = [...seats].sort((a, b) => a.coordY - b.coordY);

  const rowClusters: CanvasSeat[][] = [];

  for (const seat of sortedByY) {
    let matchedCluster = rowClusters.find((cluster) => {
      const avgY = cluster.reduce((sum, s) => sum + s.coordY, 0) / cluster.length;
      return Math.abs(seat.coordY - avgY) <= rowTolerance;
    });

    if (matchedCluster) {
      matchedCluster.push(seat);
    } else {
      rowClusters.push([seat]);
    }
  }

  rowClusters.sort((a, b) => {
    const avgA = a.reduce((sum, s) => sum + s.coordY, 0) / a.length;
    const avgB = b.reduce((sum, s) => sum + s.coordY, 0) / b.length;
    return avgA - avgB;
  });

  const labeledSeats: CanvasSeat[] = [];

  rowClusters.forEach((cluster, rowIndex) => {
    const rowLabel = String.fromCharCode(65 + (rowIndex % 26)) + (rowIndex >= 26 ? Math.floor(rowIndex / 26) : '');
    const sortedByX = [...cluster].sort((a, b) => a.coordX - b.coordX);

    sortedByX.forEach((seat, seatIndex) => {
      labeledSeats.push({
        ...seat,
        rowLabel,
        seatNumber: seatIndex + 1,
        gridRow: rowIndex + 1,
        gridCol: seatIndex + 1
      });
    });
  });

  return labeledSeats;
}

export function generateAmphitheaterPreset(
  rows: number = 8,
  seatsPerRow: number = 18,
  radius: number = 220
): CanvasSeat[] {
  const seats: CanvasSeat[] = [];
  const centerX = 500;
  const centerY = 50;

  for (let r = 0; r < rows; r++) {
    const currentRadius = radius + r * 38;
    const angleSpan = Math.PI * 0.75;
    const startAngle = (Math.PI - angleSpan) / 2;
    const angleStep = angleSpan / (seatsPerRow - 1);

    let category: SeatCategory = SeatCategory.STANDARD;
    if (r < 2) category = SeatCategory.PREMIUM;
    else if (r >= rows - 2) category = SeatCategory.ECONOMY;

    for (let s = 0; s < seatsPerRow; s++) {
      const angle = startAngle + s * angleStep;
      const coordX = Math.round(centerX - currentRadius * Math.cos(angle));
      const coordY = Math.round(centerY + currentRadius * Math.sin(angle));
      const isAccessible = (r === 0 || r === rows - 1) && (s === 0 || s === seatsPerRow - 1);

      seats.push({
        id: `seat-${r}-${s}-${Date.now()}`,
        rowLabel: String.fromCharCode(65 + r),
        seatNumber: s + 1,
        gridRow: r + 1,
        gridCol: s + 1,
        coordX,
        coordY,
        category,
        isAccessible
      });
    }
  }

  return seats;
}

export function generateCinemaPreset(
  rows: number = 10,
  cols: number = 18,
  aisleCol: number = 9
): CanvasSeat[] {
  const seats: CanvasSeat[] = [];
  const startX = 140;
  const startY = 120;
  const spacingX = 36;
  const spacingY = 40;
  const aisleGap = 44;

  for (let r = 0; r < rows; r++) {
    let category: SeatCategory = SeatCategory.STANDARD;
    if (r < 2) category = SeatCategory.PREMIUM;
    else if (r >= rows - 3) category = SeatCategory.ECONOMY;

    for (let c = 0; c < cols; c++) {
      const extraOffset = c >= aisleCol ? aisleGap : 0;
      const coordX = startX + c * spacingX + extraOffset;
      const coordY = startY + r * spacingY;
      const isAccessible = (r === 0 || r === rows - 1) && (c === 0 || c === cols - 1);

      seats.push({
        id: `seat-${r}-${c}-${Date.now()}`,
        rowLabel: String.fromCharCode(65 + r),
        seatNumber: c + 1,
        gridRow: r + 1,
        gridCol: c + 1,
        coordX,
        coordY,
        category,
        isAccessible
      });
    }
  }

  return seats;
}

export function generateAuditoriumPreset(
  rows: number = 9,
  sideCols: number = 5,
  centerCols: number = 10
): CanvasSeat[] {
  const seats: CanvasSeat[] = [];
  const startX = 120;
  const startY = 120;
  const spacingX = 36;
  const spacingY = 40;
  const aisleGap = 50;

  for (let r = 0; r < rows; r++) {
    let category: SeatCategory = SeatCategory.STANDARD;
    if (r < 2) category = SeatCategory.PREMIUM;
    else if (r >= rows - 2) category = SeatCategory.ECONOMY;

    let colIndex = 0;

    for (let c = 0; c < sideCols; c++) {
      const coordX = startX + colIndex * spacingX;
      const coordY = startY + r * spacingY;
      seats.push({
        id: `seat-${r}-${colIndex}-${Date.now()}`,
        rowLabel: String.fromCharCode(65 + r),
        seatNumber: colIndex + 1,
        gridRow: r + 1,
        gridCol: colIndex + 1,
        coordX,
        coordY,
        category,
        isAccessible: r === 0 && c === 0
      });
      colIndex++;
    }

    for (let c = 0; c < centerCols; c++) {
      const coordX = startX + colIndex * spacingX + aisleGap;
      const coordY = startY + r * spacingY;
      seats.push({
        id: `seat-${r}-${colIndex}-${Date.now()}`,
        rowLabel: String.fromCharCode(65 + r),
        seatNumber: colIndex + 1,
        gridRow: r + 1,
        gridCol: colIndex + 1,
        coordX,
        coordY,
        category,
        isAccessible: false
      });
      colIndex++;
    }

    for (let c = 0; c < sideCols; c++) {
      const coordX = startX + colIndex * spacingX + aisleGap * 2;
      const coordY = startY + r * spacingY;
      seats.push({
        id: `seat-${r}-${colIndex}-${Date.now()}`,
        rowLabel: String.fromCharCode(65 + r),
        seatNumber: colIndex + 1,
        gridRow: r + 1,
        gridCol: colIndex + 1,
        coordX,
        coordY,
        category,
        isAccessible: r === 0 && c === sideCols - 1
      });
      colIndex++;
    }
  }

  return seats;
}
