import { useEffect, useState } from "react";
import Reveal from "../components/Reveal";
import { profile, projects } from "../data";
// The 3D modules are imported on demand so this section does not pull three.js into the first load.
const setSelected = (v) => import("../three/keyframes").then(({ world }) => { world.selected = v; });

// Each row shows the real UI of the project (screenshot of the live site); if there is none yet, a drawn preview
function Preview({ p }) {
  const [src, setSrc] = useState(p.image || "");
  useEffect(() => {
    if (p.image) return;
    let alive = true;
    Promise.all([import("../three/screens"), document.fonts?.ready]).then(([m]) => alive && setSrc(m.landingDataURL(p)));
    return () => { alive = false; };
  }, [p]);
  return src ? <img src={src} alt={`${p.title} UI`} loading="lazy" decoding="async" /> : null;
}

export default function Projects() {
  const [active, setActive] = useState(-1);
  const pick = (i) => {
    const next = active === i ? -1 : i;
    setSelected(next); // the tall 3D monitor opens this project's real UI
    setActive(next);
  };
  useEffect(() => () => { setSelected(-1); }, []);

  return (
    <section id="projects" className="section right">
      <div className="note wide">
        <Reveal>
          <h2 className="note-title">
            Things I&rsquo;ve <em>made.</em>
          </h2>
          <p className="note-aside">Tap one and its real site opens on the big monitor.</p>
        </Reveal>
        <div className="works">
          {projects.map((p, i) => (
            <Reveal key={p.title} delay={0.05} y={22}>
              <article
                className={"work" + (active === i ? " is-active" : "")}
                role="button"
                tabIndex={0}
                aria-pressed={active === i}
                onClick={() => pick(i)}
                onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), pick(i))}
              >
                <div className="work-shot">
                  <Preview p={p} />
                </div>
                <div className="work-text">
                  <h3>
                    {p.title}
                    {p.featured && <small>built for BidVeda</small>}
                  </h3>
                  <p className="work-tag">{p.tag}</p>
                  <p className="work-blurb">{p.blurb}</p>
                  <p className="work-stack">{p.stack.join(" · ")}</p>
                  <p className="work-links">
                    <span>{active === i ? "On the monitor now" : "Show on monitor"}</span>
                    {p.live && (
                      <a href={p.live} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()}>
                        Visit site
                      </a>
                    )}
                    {p.github && (
                      <a href={p.github} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()}>
                        Code
                      </a>
                    )}
                  </p>
                </div>
              </article>
            </Reveal>
          ))}
          <Reveal delay={0.05} y={22}>
            <a className="work work-more" href={profile.repos} target="_blank" rel="noreferrer">
              <div className="work-more-mark" aria-hidden="true">+</div>
              <div className="work-text">
                <h3>Visit more</h3>
                <p className="work-tag">More projects on GitHub</p>
                <p className="work-blurb">
                  Smart-roots, Emotional Intelligence System, UPI fraud detection, SpaceShare and more live in my repositories, with the
                  code and a short write-up for each.
                </p>
                <p className="work-links">
                  <span>github.com/{profile.handle}</span>
                  <span className="work-more-go">See all repositories &rarr;</span>
                </p>
              </div>
            </a>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
