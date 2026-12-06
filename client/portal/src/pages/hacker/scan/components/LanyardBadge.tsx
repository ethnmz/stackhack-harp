import { type ReactNode, useEffect, useRef } from "react";

/**
 * A construction-site ID badge hanging on a hi-vis lanyard.
 *
 * Grab the badge and it swings from the hook like a pendulum; let go and it
 * settles with a damped swing. Hovering tilts it in 3D and slides a glossy
 * sheen across the vinyl sleeve. At rest the sheen sits off the card, so the
 * QR code underneath is always clean for scanners.
 *
 * Everything animates by writing transforms straight to the DOM from one
 * requestAnimationFrame loop, so dragging never re-renders React.
 */

const STRAP = { mobile: 70, desktop: 96 }; // visible strap length (px)
const MAX_ANGLE = 1.05; // rad, how far it can be pulled sideways
const STIFFNESS = 20; // g/L — sets the swing period (~1.4s)
const DAMPING = 1.7; // how quickly the swing dies out
const SWING_LIMIT = 1.2; // rad, hard stop for free swinging

const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));

function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
  );
}

function Strap({ length }: { length: number }) {
  return (
    <div
      className="relative mx-auto w-[30px] overflow-hidden rounded-b-sm bg-[#F26B1D] shadow-[inset_-3px_0_0_rgba(0,0,0,0.12)]"
      style={{ height: length }}
    >
      {/* reflective silver tape down the middle */}
      <div className="absolute inset-y-0 left-1/2 w-[9px] -translate-x-1/2 bg-[linear-gradient(90deg,#b9c0c6,#f4f7f9_45%,#c9d0d5)]" />
      <span
        className="font-sage absolute inset-0 flex items-center justify-center text-[9px] tracking-[0.3em] whitespace-nowrap text-[#2A1715]/70 uppercase"
        style={{ writingMode: "vertical-rl" }}
      >
        StackHack · StackHack · StackHack
      </span>
    </div>
  );
}

function Clip() {
  return (
    <svg
      viewBox="0 0 44 46"
      className="mx-auto -mt-1 block w-[44px]"
      aria-hidden
    >
      <defs>
        <linearGradient id="lanyard-steel" x1="0" x2="1">
          <stop offset="0" stopColor="#8f989f" />
          <stop offset="0.45" stopColor="#eef2f4" />
          <stop offset="1" stopColor="#7d868d" />
        </linearGradient>
      </defs>
      {/* strap end fold */}
      <rect x="7" y="0" width="30" height="10" rx="2" fill="#D85A12" />
      {/* swivel + spring hook */}
      <rect x="17" y="8" width="10" height="9" rx="2" fill="url(#lanyard-steel)" />
      <path
        d="M22 17c-7 0-11 5-11 11s4 11 11 11 11-5 11-11"
        fill="none"
        stroke="url(#lanyard-steel)"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path d="M33 28v-6" stroke="#6f777d" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function LanyardBadge({ children }: { children: ReactNode }) {
  const hookRef = useRef<HTMLDivElement>(null);
  const rotorRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const sheenRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const hook = hookRef.current;
    const rotor = rotorRef.current;
    const card = cardRef.current;
    const sheen = sheenRef.current;
    if (!hook || !rotor || !card || !sheen) return;

    const reduced = prefersReducedMotion();

    // pendulum state
    let angle = reduced ? 0 : 0.32; // start mid-swing so it "drops in"
    let velocity = 0;
    // hover tilt (-1..1), eased toward its target
    let hoverX = 0;
    let hoverY = 0;
    let targetHoverX = 0;
    let targetHoverY = 0;

    let dragging = false;
    let lastDragAngle = 0;
    let lastDragTime = 0;
    let raf = 0;
    let lastTime = performance.now();

    // Measured from the hook, which never rotates. (The rotor's own bounding
    // box grows and shifts as it turns, which would move the pivot mid-drag.)
    const pivot = () => {
      const r = hook.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.bottom };
    };

    const render = () => {
      const tiltY = clamp(-velocity * 7 + hoverX * 14, -28, 28);
      const tiltX = clamp(hoverY * -10, -12, 12);
      rotor.style.transform = `rotate(${angle}rad)`;
      card.style.transform = `rotateY(${tiltY}deg) rotateX(${tiltX}deg)`;
      // Read by the holographic sticker so its colours shift with the tilt.
      card.style.setProperty("--badge-tilt", String(tiltY + angle * 40));

      // Light catches the sleeve as it turns. At rest (no tilt, no swing) the
      // band is parked off the card's right edge.
      const light = clamp(Math.abs(tiltY) / 22 + Math.abs(angle) * 1.4, 0, 1);
      sheen.style.backgroundPosition = `${100 - light * 100}% 0`;
      sheen.style.opacity = String(0.35 + light * 0.65);
    };

    const step = (now: number) => {
      const dt = Math.min(0.032, (now - lastTime) / 1000);
      lastTime = now;

      if (!dragging && !reduced) {
        const accel = -STIFFNESS * Math.sin(angle) - DAMPING * velocity;
        velocity += accel * dt;
        angle += velocity * dt;
        // Soft stop: a hard flick bounces off ~70° instead of looping over.
        if (Math.abs(angle) > SWING_LIMIT) {
          angle = Math.sign(angle) * SWING_LIMIT;
          velocity *= -0.35;
        }
      }
      hoverX += (targetHoverX - hoverX) * Math.min(1, dt * 10);
      hoverY += (targetHoverY - hoverY) * Math.min(1, dt * 10);

      render();

      const settled =
        !dragging &&
        Math.abs(angle) < 0.0005 &&
        Math.abs(velocity) < 0.0005 &&
        Math.abs(hoverX - targetHoverX) < 0.001 &&
        Math.abs(hoverY - targetHoverY) < 0.001;
      if (settled) {
        angle = 0;
        velocity = 0;
        render();
        raf = 0;
        return;
      }
      raf = requestAnimationFrame(step);
    };

    const wake = () => {
      if (raf) return;
      lastTime = performance.now();
      raf = requestAnimationFrame(step);
    };

    const angleFromPointer = (e: PointerEvent) => {
      const p = pivot();
      return clamp(Math.atan2(p.x - e.clientX, e.clientY - p.y), -MAX_ANGLE, MAX_ANGLE);
    };

    const onDown = (e: PointerEvent) => {
      if (reduced || e.button > 0) return;
      dragging = true;
      card.setPointerCapture(e.pointerId);
      card.style.cursor = "grabbing";
      // Offset so grabbing doesn't snap the badge toward the pointer.
      grabOffset = angle - angleFromPointer(e);
      lastDragAngle = angle;
      lastDragTime = performance.now();
      velocity = 0;
      wake();
    };
    let grabOffset = 0;

    const onMove = (e: PointerEvent) => {
      const r = card.getBoundingClientRect();
      targetHoverX = clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1);
      targetHoverY = clamp(((e.clientY - r.top) / r.height) * 2 - 1, -1, 1);
      if (dragging) {
        const now = performance.now();
        const next = clamp(angleFromPointer(e) + grabOffset, -MAX_ANGLE, MAX_ANGLE);
        const dt = Math.max(0.008, (now - lastDragTime) / 1000);
        velocity = (next - lastDragAngle) / dt;
        lastDragAngle = next;
        lastDragTime = now;
        angle = next;
      }
      wake();
    };

    const onUp = (e: PointerEvent) => {
      if (!dragging) return;
      dragging = false;
      card.style.cursor = "";
      if (card.hasPointerCapture(e.pointerId)) {
        card.releasePointerCapture(e.pointerId);
      }
      velocity = clamp(velocity, -4.5, 4.5);
      if (e.pointerType !== "mouse") {
        targetHoverX = 0;
        targetHoverY = 0;
      }
      wake();
    };

    const onLeave = () => {
      if (dragging) return;
      targetHoverX = 0;
      targetHoverY = 0;
      wake();
    };

    card.addEventListener("pointerdown", onDown);
    card.addEventListener("pointermove", onMove);
    card.addEventListener("pointerup", onUp);
    card.addEventListener("pointercancel", onUp);
    card.addEventListener("pointerleave", onLeave);

    render();
    wake();

    return () => {
      cancelAnimationFrame(raf);
      card.removeEventListener("pointerdown", onDown);
      card.removeEventListener("pointermove", onMove);
      card.removeEventListener("pointerup", onUp);
      card.removeEventListener("pointercancel", onUp);
      card.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <div className="relative flex w-full flex-col items-center">
      {/* hook bolted under the sign */}
      <div
        ref={hookRef}
        className="relative z-10 -mt-1 h-3 w-14 rounded-b-md bg-[linear-gradient(180deg,#9aa3ab,#d9dfe3_50%,#8a939a)] shadow-[0_2px_3px_rgba(0,0,0,0.25)]"
      />

      <div
        ref={rotorRef}
        className="relative flex w-full max-w-[340px] origin-top flex-col items-center will-change-transform"
        style={{ perspective: 900 }}
      >
        <div className="md:hidden">
          <Strap length={STRAP.mobile} />
        </div>
        <div className="hidden md:block">
          <Strap length={STRAP.desktop} />
        </div>
        <Clip />

        <div
          ref={cardRef}
          className="relative -mt-2 w-full cursor-grab touch-none select-none will-change-transform [transform-style:preserve-3d]"
          aria-label="Your check-in badge. Drag to swing it."
        >
          {/* vinyl sleeve: slot punch, glossy edge, moving sheen */}
          <div className="relative rounded-[26px] border border-white/70 bg-white/35 p-2 shadow-[0_28px_50px_-26px_rgba(42,23,21,0.55),inset_0_1px_0_rgba(255,255,255,0.9)] backdrop-blur-[2px]">
            <div className="absolute top-3 left-1/2 z-20 h-2.5 w-14 -translate-x-1/2 rounded-full bg-[#2A1715]/25 shadow-[inset_0_1px_2px_rgba(0,0,0,0.35)]" />
            {children}
            <div
              ref={sheenRef}
              aria-hidden
              className="pointer-events-none absolute inset-0 z-30 rounded-[26px]"
              style={{
                backgroundImage:
                  "linear-gradient(112deg, transparent 34%, rgba(255,196,120,0.32) 42%, rgba(255,255,255,0.85) 48%, rgba(255,140,200,0.22) 52%, rgba(140,210,255,0.32) 56%, transparent 64%)",
                backgroundSize: "260% 100%",
                backgroundPosition: "100% 0",
              }}
            />
            {/* fixed gloss along the top edge of the sleeve */}
            <div
              aria-hidden
              className="pointer-events-none absolute inset-x-3 top-1.5 z-30 h-10 rounded-t-[22px] bg-[linear-gradient(180deg,rgba(255,255,255,0.55),transparent)]"
            />
          </div>
        </div>
      </div>

      <p className="mt-5 text-xs font-medium text-[#2A1715]/55 motion-reduce:hidden">
        Drag the badge to give it a swing
      </p>
    </div>
  );
}
