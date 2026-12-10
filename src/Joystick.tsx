import { useEffect, useRef, useState } from "react";
import { Box, useColorModeValue } from "@chakra-ui/react";

type Props = {
  /**
   * Called every animation frame while the knob is deflected, with the
   * deflection (-1..1 on each axis; +x right, +y up) and the elapsed seconds.
   */
  onMove: (x: number, y: number, dt: number) => void;
  size?: number;
  label: string;
};

// Virtual joystick: drag the knob away from the centre and hold it there to
// keep moving; let go and it springs back. Arrow keys nudge in steps.
export default function Joystick({ onMove, size = 112, label }: Props) {
  const baseRef = useRef<HTMLDivElement>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 }); // -1..1, +y down (screen)
  const knobRef = useRef(knob);
  knobRef.current = knob;
  const onMoveRef = useRef(onMove);
  onMoveRef.current = onMove;
  const activeRef = useRef(false);

  const knobSize = size * 0.42;
  const travel = (size - knobSize) / 2;

  // Animation loop: runs only while the knob is off-centre.
  const deflected = knob.x !== 0 || knob.y !== 0;
  useEffect(() => {
    if (!deflected) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const k = knobRef.current;
      onMoveRef.current(k.x, -k.y, dt);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [deflected]);

  function update(evt: React.PointerEvent) {
    const rect = baseRef.current!.getBoundingClientRect();
    let x = (evt.clientX - (rect.left + rect.width / 2)) / travel;
    let y = (evt.clientY - (rect.top + rect.height / 2)) / travel;
    const len = Math.hypot(x, y);
    if (len > 1) {
      x /= len;
      y /= len;
    }
    // small dead zone so a tap doesn't drift
    if (len < 0.08) {
      x = 0;
      y = 0;
    }
    setKnob({ x, y });
  }

  function onPointerDown(evt: React.PointerEvent<HTMLDivElement>) {
    activeRef.current = true;
    baseRef.current?.setPointerCapture?.(evt.pointerId);
    update(evt);
  }
  function onPointerMove(evt: React.PointerEvent<HTMLDivElement>) {
    if (activeRef.current) update(evt);
  }
  function release(evt: React.PointerEvent<HTMLDivElement>) {
    activeRef.current = false;
    baseRef.current?.releasePointerCapture?.(evt.pointerId);
    setKnob({ x: 0, y: 0 });
  }

  function onKeyDown(evt: React.KeyboardEvent) {
    const step = 0.25; // a quarter-second push at full deflection
    const dirs: Record<string, [number, number]> = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, 1],
      ArrowDown: [0, -1],
    };
    const d = dirs[evt.key];
    if (!d) return;
    evt.preventDefault();
    onMove(d[0], d[1], step);
  }

  const baseBg = useColorModeValue("gray.100", "gray.700");
  const baseBorder = useColorModeValue("gray.300", "gray.500");
  const knobBg = useColorModeValue("blue.500", "blue.300");
  const tick = useColorModeValue("gray.400", "gray.400");

  return (
    <Box
      ref={baseRef}
      role="application"
      aria-label={label}
      tabIndex={0}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={release}
      onPointerCancel={release}
      onKeyDown={onKeyDown}
      position="relative"
      w={`${size}px`}
      h={`${size}px`}
      flexShrink={0}
      rounded="full"
      bg={baseBg}
      border="2px solid"
      borderColor={baseBorder}
      cursor="grab"
      userSelect="none"
      style={{ touchAction: "none" }}
      _focusVisible={{ outline: "2px solid", outlineColor: knobBg, outlineOffset: "2px" }}
    >
      {/* direction ticks */}
      {[
        { top: "6px", left: "50%", transform: "translateX(-50%) rotate(0deg)" },
        { bottom: "6px", left: "50%", transform: "translateX(-50%) rotate(180deg)" },
        { left: "6px", top: "50%", transform: "translateY(-50%) rotate(-90deg)" },
        { right: "6px", top: "50%", transform: "translateY(-50%) rotate(90deg)" },
      ].map((pos, i) => (
        <Box
          key={i}
          position="absolute"
          w={0}
          h={0}
          borderLeft="5px solid transparent"
          borderRight="5px solid transparent"
          borderBottom="7px solid"
          borderBottomColor={tick}
          {...pos}
        />
      ))}
      <Box
        position="absolute"
        w={`${knobSize}px`}
        h={`${knobSize}px`}
        left="50%"
        top="50%"
        rounded="full"
        bg={knobBg}
        shadow="md"
        style={{
          transform: `translate(calc(-50% + ${knob.x * travel}px), calc(-50% + ${knob.y * travel}px))`,
          transition: activeRef.current ? "none" : "transform 120ms ease-out",
        }}
      />
    </Box>
  );
}
