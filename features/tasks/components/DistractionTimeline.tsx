import { View } from "react-native";
import Svg, { Circle, Line, Rect } from "react-native-svg";
import type { SessionTimeline } from "../utils/summarizeSession";

const TRACK_COLOR = "#e2e8f0"; // slate-200
const PAUSE_COLOR = "#f1f5f9"; // slate-100
const DOT_COLOR = "#f43f5e"; // rose-500
const AXIS_COLOR = "#94a3b8"; // slate-400

interface DistractionTimelineProps {
  timeline: SessionTimeline;
  width?: number;
  height?: number;
}

export function DistractionTimeline({
  timeline,
  width = 320,
  height = 60,
}: DistractionTimelineProps) {
  const { sessionStartMs, sessionEndMs, events, pauses } = timeline;
  const spanMs = sessionEndMs - sessionStartMs;

  if (spanMs <= 0) return null;

  const pad = 16;
  const trackY = height / 2;
  const trackWidth = width - pad * 2;
  const dotRadius = 5;

  const toX = (offsetMs: number) => pad + (offsetMs / spanMs) * trackWidth;

  return (
    <View style={{ width, height }}>
      <Svg width={width} height={height}>
        <Line
          x1={pad}
          y1={trackY}
          x2={width - pad}
          y2={trackY}
          stroke={TRACK_COLOR}
          strokeWidth={2}
        />

        {pauses.map((pause, i) => (
          <Rect
            key={`p-${i}`}
            x={toX(pause.startOffsetMs)}
            y={trackY - 12}
            width={toX(pause.endOffsetMs) - toX(pause.startOffsetMs)}
            height={24}
            fill={PAUSE_COLOR}
            opacity={0.7}
            rx={4}
          />
        ))}

        {events.map((event, i) => (
          <Circle
            key={`e-${i}`}
            cx={toX(event.offsetMs)}
            cy={trackY}
            r={dotRadius}
            fill={DOT_COLOR}
          />
        ))}

        <Line
          x1={pad}
          y1={trackY + 10}
          x2={pad}
          y2={trackY + 16}
          stroke={AXIS_COLOR}
          strokeWidth={1}
        />
        <Line
          x1={width - pad}
          y1={trackY + 10}
          x2={width - pad}
          y2={trackY + 16}
          stroke={AXIS_COLOR}
          strokeWidth={1}
        />
      </Svg>
    </View>
  );
}
