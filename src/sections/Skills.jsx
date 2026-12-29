import Reveal from "../components/Reveal";
import { skills } from "../data";

export default function Skills() {
  return (
    <section id="skills" className="section left">
      <div className="note">
        <Reveal>
          <h2 className="note-title">
            What I <em>reach for.</em>
          </h2>
        </Reveal>
        <dl className="stack">
          {skills.map((g, i) => (
            <Reveal key={g.group} delay={0.06 + i * 0.07} y={16}>
              <div className={"stack-row" + (g.hot ? " hot" : "")}>
                <dt>{g.group}</dt>
                <dd>{[...new Set(g.items)].join(", ")}</dd>
              </div>
            </Reveal>
          ))}
        </dl>
      </div>
    </section>
  );
}
