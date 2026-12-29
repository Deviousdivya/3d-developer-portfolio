import { useEffect, useRef, useState } from "react";

// The intro plays on a desktop monitor, like the one on the 3D desk: power-on, boot messages, a sign-in page,
// then a welcome page with the portrait, and finally the view pushes into the screen and the landing page arrives.
// It also hides the 3D scene's start-up work: the boot bar only completes once the scene is ready (or after a safety timeout).
const LINES = [
  ["DIVYA-OS firmware 1.0", ""],
  ["Checking memory", "ok"],
  ["Loading React · Django · Docker", "ok"],
  ["Starting scrapers", "ok"],
  ["Building the 3D desk", "ok"],
  ["Mounting the monitors", "ok"],
];
const TOKENS = ["</>", "{ }", "docker", "react", "django", "scrape()", "three.js", "git push"];
const WELCOME = "Welcome".split("");

const reduced = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const T = reduced ? { line: 100, boot: 900, login: 600, hold: 1400 } : { line: 420, boot: 3900, login: 2300, hold: 3200 };

export default function Intro({ onDone }) {
  const [phase, setPhase] = useState("boot"); // boot -> login -> welcome -> out
  const [shown, setShown] = useState(0);
  const [pct, setPct] = useState(0);
  const doneRef = useRef(false);
  const stageRef = useRef(null);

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
    ["/photo-portrait.webp", "/photo-face.webp"].forEach((s) => { new Image().src = s; });
    return () => { document.body.style.overflow = ""; };
  }, []);

  // the monitor leans toward the pointer
  useEffect(() => {
    if (reduced) return;
    const el = stageRef.current;
    const move = (e) => {
      if (!el) return;
      el.style.setProperty("--ry", ((e.clientX / window.innerWidth - 0.5) * 9).toFixed(2) + "deg");
      el.style.setProperty("--rx", ((0.5 - e.clientY / window.innerHeight) * 6).toFixed(2) + "deg");
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, []);

  // boot lines
  useEffect(() => {
    const ids = LINES.map((_, i) => setTimeout(() => setShown(i + 1), 900 + i * T.line));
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
      if (went) return;
      if (e < 900) { raf = requestAnimationFrame(tick); return; } // the screen is still powering on
      const k = Math.min(0.9, ((e - 900) / T.boot) * 0.9);
      if (ready && e - 900 >= T.boot) {
        went = true;
        setPct(100);
        setTimeout(() => setPhase("login"), 500);
        return;
      }
      setPct(Math.round(k * 100));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); clearTimeout(cap); window.removeEventListener("scene-ready", onReady); };
  }, []);

  // login -> welcome -> hand over to the landing page
  useEffect(() => {
    if (phase === "login") {
      const id = setTimeout(() => setPhase("welcome"), T.login);
      return () => clearTimeout(id);
    }
    if (phase === "welcome") {
      const id = setTimeout(finish, T.hold);
      return () => clearTimeout(id);
    }
  }, [phase]);

  const [gone, setGone] = useState(false);
  useEffect(() => {
    if (phase !== "out") return;
    const id = setTimeout(() => setGone(true), 1300);
    return () => clearTimeout(id);
  }, [phase]);
  if (gone) return null;

  return (
    <div className={"intro is-" + phase} role="dialog" aria-label="Starting up">
      <div className="intro-glow" aria-hidden="true" />
      <div className="intro-tokens" aria-hidden="true">
        {TOKENS.map((t, i) => (
          <span key={t} style={{ "--i": i }}>{t}</span>
        ))}
      </div>

      <div className="stage" ref={stageRef}>
        <div className="monitor">
          <div className="m-bezel">
            <i className="intro-cam" aria-hidden="true" />
            <div className="screen">
              <div className="screen-on">
                {/* page 1: boot */}
                <div className="page boot">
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

                {/* page 2: sign in */}
                <div className="page login">
                  <div className="login-avatar">
                    <img src="/photo-face.webp" alt="" />
                  </div>
                  <p className="login-name">Divya Bharat</p>
                  <div className="login-pass" aria-hidden="true">
                    <i /><i /><i /><i /><i /><i /><i /><i />
                  </div>
                  <p className="login-note">signing in…</p>
                </div>

                {/* page 3: welcome */}
                <div className="page welcome">
                  <img src="/photo-portrait.webp" alt="Divya Bharat" />
                  <div className="welcome-shade" />
                  <div className="welcome-text">
                    <h1 aria-label="Welcome">
                      {WELCOME.map((c, i) => (
                        <span key={i} aria-hidden="true" style={{ "--i": i }}>{c}</span>
                      ))}
                    </h1>
                    <p className="welcome-sub">I&rsquo;m Divya Bharat &nbsp;·&nbsp; full-stack developer</p>
                  </div>
                </div>
              </div>
              <i className="screen-flash" aria-hidden="true" />
            </div>
          </div>
          <div className="m-chin"><span /></div>
        </div>
        <div className="m-neck" aria-hidden="true" />
        <div className="m-foot" aria-hidden="true" />
        <div className="m-reflect" aria-hidden="true" />
      </div>

      {phase !== "out" && (
        <button className="intro-skip" onClick={finish}>
          Skip
        </button>
      )}
    </div>
  );
}
