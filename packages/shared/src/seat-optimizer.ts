import { ShowLiveSeatDto, SeatCategory, CustomerSeatStatus, BestSeatRecommendation } from './index.js';

export function findBestSeatsForGroup(
  allSeats: ShowLiveSeatDto[],
  partySize: number,
  categoryPreference: SeatCategory | 'ANY' = 'ANY'
): BestSeatRecommendation | null {
  if (partySize <= 0 || allSeats.length === 0) return null;

  const availableSeats = allSeats.filter((s) => {
    if (s.status !== CustomerSeatStatus.AVAILABLE) return false;
    if (categoryPreference !== 'ANY' && s.category !== categoryPreference) return false;
    return true;
  });

  if (availableSeats.length < partySize) return null;

  let minCol = Infinity;
  let maxCol = -Infinity;
  let minRow = Infinity;
  let maxRow = -Infinity;

  for (const s of allSeats) {
    if (s.gridCol < minCol) minCol = s.gridCol;
    if (s.gridCol > maxCol) maxCol = s.gridCol;
    if (s.gridRow < minRow) minRow = s.gridRow;
    if (s.gridRow > maxRow) maxRow = s.gridRow;
  }

  const centerCol = (minCol + maxCol) / 2;
  const totalRowSpan = Math.max(1, maxRow - minRow);
  const totalColSpan = Math.max(1, maxCol - minCol);
  const sweetSpotRow = minRow + Math.round(totalRowSpan * 0.35);

  const rowMap = new Map<number, ShowLiveSeatDto[]>();
  for (const s of availableSeats) {
    if (!rowMap.has(s.gridRow)) {
      rowMap.set(s.gridRow, []);
    }
    rowMap.get(s.gridRow)!.push(s);
  }

  for (const [_, list] of rowMap.entries()) {
    list.sort((a, b) => a.gridCol - b.gridCol);
  }

  const contiguousBlocks: {
    seats: ShowLiveSeatDto[];
    score: number;
    rowLabel: string;
    category: SeatCategory;
  }[] = [];

  for (const [rowIdx, rowSeats] of rowMap.entries()) {
    if (rowSeats.length < partySize) continue;

    for (let i = 0; i <= rowSeats.length - partySize; i++) {
      const candidate = rowSeats.slice(i, i + partySize);

      let isConsecutive = true;
      for (let j = 0; j < candidate.length - 1; j++) {
        if (candidate[j + 1].gridCol !== candidate[j].gridCol + 1) {
          isConsecutive = false;
          break;
        }
      }

      if (!isConsecutive) continue;

      const blockCenterCol = (candidate[0].gridCol + candidate[candidate.length - 1].gridCol) / 2;
      const colDistRatio = Math.abs(blockCenterCol - centerCol) / (totalColSpan / 2);
      const centralityScore = Math.max(0, 100 - colDistRatio * 60);

      const rowDistRatio = Math.abs(rowIdx - sweetSpotRow) / totalRowSpan;
      const rowScore = Math.max(0, 100 - rowDistRatio * 50);

      const catMultiplier =
        candidate[0].category === SeatCategory.PREMIUM
          ? 1.25
          : candidate[0].category === SeatCategory.STANDARD
          ? 1.1
          : 1.0;

      const totalScore = (centralityScore * 0.55 + rowScore * 0.45) * catMultiplier;

      contiguousBlocks.push({
        seats: candidate,
        score: totalScore,
        rowLabel: candidate[0].rowLabel,
        category: candidate[0].category
      });
    }
  }

  if (contiguousBlocks.length > 0) {
    contiguousBlocks.sort((a, b) => b.score - a.score);
    const best = contiguousBlocks[0];
    const totalPrice = best.seats.reduce((sum, s) => sum + s.price, 0);

    return {
      seats: best.seats,
      isSplit: false,
      description: `Optimal ${partySize}-Seat Contiguous Block in Row ${best.rowLabel} (${best.category} Tier)`,
      totalPrice,
      score: Math.round(best.score),
      category: best.category
    };
  }

  const subBlocks: {
    seats: ShowLiveSeatDto[];
    rowIdx: number;
    centerCol: number;
    score: number;
  }[] = [];

  for (const [rowIdx, rowSeats] of rowMap.entries()) {
    let currentRun: ShowLiveSeatDto[] = [];

    for (let i = 0; i < rowSeats.length; i++) {
      if (currentRun.length === 0) {
        currentRun.push(rowSeats[i]);
      } else {
        const last = currentRun[currentRun.length - 1];
        if (rowSeats[i].gridCol === last.gridCol + 1) {
          currentRun.push(rowSeats[i]);
        } else {
          if (currentRun.length >= 1) {
            const bCenter = (currentRun[0].gridCol + currentRun[currentRun.length - 1].gridCol) / 2;
            const cDist = Math.abs(bCenter - centerCol) / (totalColSpan / 2);
            const rDist = Math.abs(rowIdx - sweetSpotRow) / totalRowSpan;
            subBlocks.push({
              seats: [...currentRun],
              rowIdx,
              centerCol: bCenter,
              score: Math.max(0, 100 - cDist * 50 - rDist * 40)
            });
          }
          currentRun = [rowSeats[i]];
        }
      }
    }

    if (currentRun.length >= 1) {
      const bCenter = (currentRun[0].gridCol + currentRun[currentRun.length - 1].gridCol) / 2;
      const cDist = Math.abs(bCenter - centerCol) / (totalColSpan / 2);
      const rDist = Math.abs(rowIdx - sweetSpotRow) / totalRowSpan;
      subBlocks.push({
        seats: currentRun,
        rowIdx,
        centerCol: bCenter,
        score: Math.max(0, 100 - cDist * 50 - rDist * 40)
      });
    }
  }

  subBlocks.sort((a, b) => b.seats.length - a.seats.length || b.score - a.score);

  const selectedSeats: ShowLiveSeatDto[] = [];
  let needed = partySize;

  for (const block of subBlocks) {
    if (needed <= 0) break;
    const takeCount = Math.min(needed, block.seats.length);
    selectedSeats.push(...block.seats.slice(0, takeCount));
    needed -= takeCount;
  }

  if (selectedSeats.length < partySize) {
    const remaining = availableSeats.filter((s) => !selectedSeats.some((sel) => sel.id === s.id));
    remaining.sort((a, b) => {
      const distA = Math.hypot(a.gridCol - centerCol, a.gridRow - sweetSpotRow);
      const distB = Math.hypot(b.gridCol - centerCol, b.gridRow - sweetSpotRow);
      return distA - distB;
    });

    const neededExtra = partySize - selectedSeats.length;
    selectedSeats.push(...remaining.slice(0, neededExtra));
  }

  if (selectedSeats.length < partySize) return null;

  const rows = Array.from(new Set(selectedSeats.map((s) => s.rowLabel))).sort();
  const totalPrice = selectedSeats.reduce((sum, s) => sum + s.price, 0);

  const categories = Array.from(new Set(selectedSeats.map((s) => s.category)));
  const primaryCategory = categories.length === 1 ? categories[0] : 'MIXED';

  const description =
    rows.length === 1
      ? `Split across 2 sections in Row ${rows[0]} (Nearest adjacent seats)`
      : `Split across adjacent rows (${rows.map((r) => `Row ${r}`).join(' & ')})`;

  return {
    seats: selectedSeats,
    isSplit: true,
    description,
    totalPrice,
    score: 65,
    category: primaryCategory
  };
}
