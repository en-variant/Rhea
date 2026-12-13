'use client';

import { memo } from 'react';
import { Puzzle, X } from 'lucide-react';
import { Button } from '@/components/ui/AuthPrimitives';
import { BLOCK_CATALOG_MAP } from '@/lib/studio/blocks';
import type { BlockType, Socket } from '@/lib/studio/schema';

interface SocketBlockProps {
  socket: Socket;
  draggingType?: BlockType | null;
  onFill: (socketId: string, blockType: BlockType) => void;
  onSkip: (socketId: string) => void;
  onDragEnd?: () => void;
}

export const SocketBlock = memo(function SocketBlock({
  socket,
  draggingType,
  onFill,
  onSkip,
  onDragEnd,
}: SocketBlockProps) {
  const isCompatible =
    draggingType != null && socket.accepts.includes(draggingType);
  const isIncompatible =
    draggingType != null && !socket.accepts.includes(draggingType);

  return (
    <div
      className={`mx-auto my-3 max-w-2xl rounded-xl border-2 border-dashed px-4 py-4 text-forestDeep transition-colors ${
        isCompatible
          ? 'border-forest bg-forest/10'
          : isIncompatible
            ? 'border-[#B8432F]/40 bg-cream/70'
            : 'border-forest/35 bg-cream/90'
      }`}
      data-socket-id={socket.id}
      onDragOver={(e) => {
        if (isCompatible) {
          e.preventDefault();
          e.dataTransfer.dropEffect = 'copy';
        }
      }}
      onDrop={(e) => {
        if (!isCompatible || !draggingType) return;
        e.preventDefault();
        onFill(socket.id, draggingType);
        onDragEnd?.();
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm font-medium">
          <Puzzle className="h-4 w-4 text-forest" aria-hidden="true" />
          <span>{socket.label}</span>
          {isCompatible ? (
            <span className="text-xs text-forest font-semibold">
              Drop to fill
            </span>
          ) : isIncompatible ? (
            <span className="text-xs text-[#B8432F]">
              Does not accept {BLOCK_CATALOG_MAP[draggingType]?.label ?? draggingType}
            </span>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {socket.accepts.map((blockType) => {
            const label = BLOCK_CATALOG_MAP[blockType]?.label ?? blockType;
            return (
              <Button
                key={blockType}
                variant="secondary"
                className="min-h-11! px-3! py-1.5! text-xs!"
                onClick={() => onFill(socket.id, blockType)}
              >
                <Puzzle className="h-3.5 w-3.5" aria-hidden="true" />
                Fill with {label}
              </Button>
            );
          })}
          <Button
            variant="ghost"
            className="min-h-11! px-3! py-1.5! text-xs!"
            onClick={() => onSkip(socket.id)}
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            Skip
          </Button>
        </div>
      </div>
    </div>
  );
});
