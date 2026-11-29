import { useEffect, useRef, useState } from "react";

// A short "laptop starting up" screen shown before the landing page: boot messages, a progress bar,
// then a full-screen welcome with the portrait. It also hides the 3D scene's start-up work: the bar only
// completes once the scene is ready (or after a safety timeout).
const LINES = [
  ["DIVYA-BOOK firmware 1.0", ""],
  ["Checking memory", "ok"],
  ["Loading React · Django · Docker", "ok"],
  ["Starting scrapers", "ok"],
  ["Building the 3D desk", "ok"],
  ["Signing in as Divya", "ok"],
];

const reduced = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const T = reduced ? { line: 120, boot: 900, hold: 1400 } : { line: 440, boot: 3900, hold: 3000 };

export default function Intro({ onDone }) {
  const [phase, setPhase] = useState("boot"); // boot -> welcome -> out
  const [shown, setShown] = useState(0);
  const [pct, setPct] = useState(0);
  const doneRef = useRef(false);

  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    setPhase("out");
    import("../three/keyframes").then(({ world }) => { world.photoT0 = performance.now(); }).catch(() => {});
    onDone();
  };

  useEffect(() => {
    document.body.style.overflow = "hidden";
    window.scrollTo(0, 0);
    new Image().src = "/photo-portrait.webp";
    return () => { document.body.style.overflow = ""; };
  }, []);

  // boot lines
  useEffect(() => {
    const ids = LINES.map((_, i) => setTimeout(() => setShown(i + 1), 300 + i * T.line));
    return () => ids.forEach(clearTimeout);
  }, []);

  // progress bar: eases to 90%, completes when the scene is ready
  useEffect(() => {
    const t0 = performance.now();
    let raf = 0, ready = !!window.__sceneReady, went = false;
    const onReady = () => { ready = true; };
    window.addEventListener("scene-ready", onReady);
    const cap = setTimeout(() => { ready = true; }, 14000);
    const tick = (now) => {
      const e = now - t0;
      if (!went) {
        const base = Math.min(0.9, (e / T.boot) * 0.9);
        if (ready && e >= T.boot) {
          went = true;
          setPct(100);
          setTimeout(() => setPhase("welcome"), 450);
          return;
        }
        setPct(Math.round(base * 100));
        raf = requestAnimationFrame(tick);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); clearTimeout(cap); window.removeEventListener("scene-ready", onReady); };
  }, []);

  // welcome -> hand over to the landing page
  useEffect(() => {
    if (phase !== "welcome") return;
    const id = setTimeout(finish, T.hold);
    return () => clearTimeout(id);
  }, [phase]);

  const [gone, setGone] = useState(false);
  useEffect(() => {
    if (phase !== "out") return;
    const id = setTimeout(() => setGone(true), 1100);
    return () => clearTimeout(id);
  }, [phase]);
  if (gone) return null;

  return (
    <div className={"intro is-" + phase} role="dialog" aria-label="Starting up">
      <div className="laptop">
        <div className="lid">
          <div className="bezel">
            <i className="intro-cam" aria-hidden="true" />
            <div className="screen">
              <div className="boot" aria-hidden={phase !== "boot"}>
                <div className="boot-mark">D</div>
                <ul className="boot-log">
                  {LINES.slice(0, shown).map(([text, ok]) => (
                    <li key={text}>
                      <span>{text}</span>
                      {ok && <b>{ok}</b>}
                    </li>
                  ))}
                </ul>
                <div className="boot-bar" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
                  <span style={{ width: pct + "%" }} />
                </div>
                <p className="boot-pct">{pct < 100 ? `starting up… ${pct}%` : "ready"}</p>
              </div>

              <div className="welcome">
                <img src="/photo-portrait.webp" alt="Divya Bharat" />
                <div className="welcome-shade" />
                <div className="welcome-text">
                  <h1>Welcome</h1>
                  <p className="welcome-sub">I&rsquo;m Divya Bharat &nbsp;·&nbsp; full-stack developer</p>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="deck" aria-hidden="true"><span /></div>
      </div>

      {phase !== "out" && (
        <button className="intro-skip" onClick={finish}>
          Skip
        </button>
      )}
    </div>
  );
}
