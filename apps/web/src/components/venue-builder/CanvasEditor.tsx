import React, { useState, useRef, useEffect } from 'react';
import { SeatCategory } from '@ticket-booking/shared';
import { CanvasSeat, EditorTool } from './types';

interface CanvasEditorProps {
  seats: CanvasSeat[];
  currentTool: EditorTool;
  onSeatsChange: (seats: CanvasSeat[]) => void;
  onSaveHistory: (seats: CanvasSeat[]) => void;
}

export const CanvasEditor: React.FC<CanvasEditorProps> = ({
  seats,
  currentTool,
  onSeatsChange,
  onSaveHistory
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  const [isMouseDown, setIsMouseDown] = useState(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null);
  const [dragCurrent, setDragCurrent] = useState<{ x: number; y: number } | null>(null);
  const [hoveredSeat, setHoveredSeat] = useState<CanvasSeat | null>(null);

  const getCanvasCoordinates = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!containerRef.current) return { x: 0, y: 0 };
    const rect = containerRef.current.getBoundingClientRect();
    const x = Math.round((e.clientX - rect.left) / zoom);
    const y = Math.round((e.clientY - rect.top) / zoom);
    return { x, y };
  };

  const applyToolToSeat = (seatId: string, currentSeats: CanvasSeat[]): CanvasSeat[] => {
    return currentSeats.map((s) => {
      if (s.id !== seatId) return s;

      if (currentTool === 'paint_premium') {
        return { ...s, category: SeatCategory.PREMIUM };
      }
      if (currentTool === 'paint_standard') {
        return { ...s, category: SeatCategory.STANDARD };
      }
      if (currentTool === 'paint_economy') {
        return { ...s, category: SeatCategory.ECONOMY };
      }
      if (currentTool === 'paint_accessible') {
        return { ...s, isAccessible: !s.isAccessible };
      }
      if (currentTool === 'select') {
        return { ...s, selected: !s.selected };
      }
      return s;
    });
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const coords = getCanvasCoordinates(e);
    setIsMouseDown(true);
    setDragStart(coords);
    setDragCurrent(coords);

    if (currentTool === 'add') {
      const snapX = Math.round(coords.x / 20) * 20;
      const snapY = Math.round(coords.y / 20) * 20;

      const seatExists = seats.some(
        (s) => Math.hypot(s.coordX - snapX, s.coordY - snapY) < 18
      );

      if (!seatExists) {
        const newSeat: CanvasSeat = {
          id: `seat-manual-${Date.now()}`,
          rowLabel: '?',
          seatNumber: seats.length + 1,
          gridRow: 1,
          gridCol: 1,
          coordX: snapX,
          coordY: snapY,
          category: SeatCategory.STANDARD,
          isAccessible: false
        };
        const updated = [...seats, newSeat];
        onSeatsChange(updated);
        onSaveHistory(updated);
      }
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const coords = getCanvasCoordinates(e);
    if (isMouseDown) {
      setDragCurrent(coords);
    }
  };

  const handleMouseUp = () => {
    if (!isMouseDown) return;

    if (dragStart && dragCurrent && currentTool === 'select') {
      const minX = Math.min(dragStart.x, dragCurrent.x);
      const maxX = Math.max(dragStart.x, dragCurrent.x);
      const minY = Math.min(dragStart.y, dragCurrent.y);
      const maxY = Math.max(dragStart.y, dragCurrent.y);

      const isBox = Math.abs(dragStart.x - dragCurrent.x) > 6 || Math.abs(dragStart.y - dragCurrent.y) > 6;

      if (isBox) {
        const updated = seats.map((s) => {
          const inBox = s.coordX >= minX && s.coordX <= maxX && s.coordY >= minY && s.coordY <= maxY;
          return { ...s, selected: inBox };
        });
        onSeatsChange(updated);
      }
    }

    setIsMouseDown(false);
    setDragStart(null);
    setDragCurrent(null);
  };

  const handleSeatClick = (seat: CanvasSeat, e: React.MouseEvent) => {
    e.stopPropagation();

    if (currentTool === 'eraser') {
      const updated = seats.filter((s) => s.id !== seat.id);
      onSeatsChange(updated);
      onSaveHistory(updated);
      return;
    }

    const updated = applyToolToSeat(seat.id, seats);
    onSeatsChange(updated);
    onSaveHistory(updated);
  };

  const handleSeatMouseEnter = (seat: CanvasSeat) => {
    setHoveredSeat(seat);

    if (isMouseDown && (currentTool.startsWith('paint_') || currentTool === 'eraser')) {
      if (currentTool === 'eraser') {
        const updated = seats.filter((s) => s.id !== seat.id);
        onSeatsChange(updated);
      } else {
        const updated = applyToolToSeat(seat.id, seats);
        onSeatsChange(updated);
      }
    }
  };

  useEffect(() => {
    const handleMouseUpGlobal = () => {
      if (isMouseDown) {
        setIsMouseDown(false);
        setDragStart(null);
        setDragCurrent(null);
        onSaveHistory(seats);
      }
    };
    window.addEventListener('mouseup', handleMouseUpGlobal);
    return () => window.removeEventListener('mouseup', handleMouseUpGlobal);
  }, [isMouseDown, seats]);

  const selectionRect =
    isMouseDown && dragStart && dragCurrent && currentTool === 'select'
      ? {
          left: Math.min(dragStart.x, dragCurrent.x),
          top: Math.min(dragStart.y, dragCurrent.y),
          width: Math.abs(dragStart.x - dragCurrent.x),
          height: Math.abs(dragStart.y - dragCurrent.y)
        }
      : null;

  return (
    <div className="canvas-wrapper">
      <div className="canvas-zoom-controls">
        <button className="zoom-btn" onClick={() => setZoom((z) => Math.min(1.6, z + 0.1))}>
          +
        </button>
        <span className="zoom-indicator">{Math.round(zoom * 100)}%</span>
        <button className="zoom-btn" onClick={() => setZoom((z) => Math.max(0.6, z - 0.1))}>
          -
        </button>
        <button className="zoom-btn" onClick={() => setZoom(1)}>
          Reset
        </button>
      </div>

      <div
        ref={containerRef}
        className={`canvas-container tool-${currentTool}`}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        style={{ transform: `scale(${zoom})`, transformOrigin: 'top center' }}
      >
        <div className="stage-banner">
          <div className="stage-arch" />
          <span>STAGE / SCREEN AREA</span>
        </div>

        {seats.map((seat) => {
          const categoryClass = seat.category.toLowerCase();
          const isAccessibleClass = seat.isAccessible ? 'is-accessible' : '';
          const isSelectedClass = seat.selected ? 'is-selected' : '';

          return (
            <div
              key={seat.id}
              className={`seat-node cat-${categoryClass} ${isAccessibleClass} ${isSelectedClass}`}
              style={{ left: `${seat.coordX}px`, top: `${seat.coordY}px` }}
              onClick={(e) => handleSeatClick(seat, e)}
              onMouseEnter={() => handleSeatMouseEnter(seat)}
              onMouseLeave={() => setHoveredSeat(null)}
            >
              <span className="seat-label">
                {seat.rowLabel}
                {seat.seatNumber}
              </span>
              {seat.isAccessible && <span className="accessible-marker">♿</span>}
            </div>
          );
        })}

        {selectionRect && (
          <div
            className="marquee-box"
            style={{
              left: `${selectionRect.left}px`,
              top: `${selectionRect.top}px`,
              width: `${selectionRect.width}px`,
              height: `${selectionRect.height}px`
            }}
          />
        )}
      </div>

      {hoveredSeat && (
        <div className="seat-tooltip">
          <strong>
            Row {hoveredSeat.rowLabel} — Seat {hoveredSeat.seatNumber}
          </strong>
          <div>
            Category: <span className="tooltip-cat">{hoveredSeat.category}</span>
          </div>
          {hoveredSeat.isAccessible && <div className="tooltip-acc">♿ Accessible Seat</div>}
        </div>
      )}
    </div>
  );
};
