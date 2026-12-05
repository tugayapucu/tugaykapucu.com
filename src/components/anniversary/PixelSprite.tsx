import { memo } from "react";

type Props = {
  rows: string[];
  palette: Record<string, string>;
  /** Screen pixels per sprite pixel. */
  scale?: number;
  className?: string;
};

/** Renders a pixel grid as a crisp SVG, merging horizontal runs of one colour into a single rect. */
function PixelSprite({ rows, palette, scale = 5, className }: Props) {
  const width = rows[0]?.length ?? 0;
  const height = rows.length;
  const rects: React.ReactElement[] = [];

  rows.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      let end = x + 1;
      while (end < row.length && row[end] === ch) end++;
      if (ch !== "." && palette[ch]) {
        rects.push(
          <rect key={`${x}-${y}`} x={x} y={y} width={end - x} height={1} fill={palette[ch]} />
        );
      }
      x = end;
    }
  });

  return (
    <svg
      width={width * scale}
      height={height * scale}
      viewBox={`0 0 ${width} ${height}`}
      shapeRendering="crispEdges"
      // block: an inline svg leaves a gap under itself for text descenders, which lifts sprites off the ground
      className={`block ${className ?? ""}`}
      aria-hidden="true"
    >
      {rects}
    </svg>
  );
}

export default memo(PixelSprite);
