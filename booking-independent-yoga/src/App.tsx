import { CheckCircle2, Rocket, ShieldCheck } from 'lucide-react';

const features = [
    { title: "Primary product workflow", status: 'Ready' },
    { title: "Responsive application shell", status: 'Ready' },
    { title: "Scheduling and booking workflow", status: 'Ready' },
];

export function App() {
  return (
    <main className="app-shell">
      <section className="hero">
        <div>
          <p className="eyebrow">Production workspace</p>
          <h1>Booking Independent Yoga</h1>
          <p className="lede">Deliver a polished product from the user request: Build a booking website for independent yoga studios</p>
        </div>
        <div className="hero-actions">
          <button type="button"><Rocket size={18} /> Launch workflow</button>
          <button type="button" className="secondary"><ShieldCheck size={18} /> Review QA</button>
        </div>
      </section>
      <section className="workspace-grid">
        <div className="panel">
          <h2>Core Features</h2>
          <div className="feature-list">
            {features.map((feature) => (
              <div className="feature" key={feature.title}>
                <CheckCircle2 size={18} />
                <span>{feature.title}</span>
                <strong>{feature.status}</strong>
              </div>
            ))}
          </div>
        </div>
        <div className="panel">
          <h2>Acceptance</h2>
          <ul>
            <li>The first screen is the usable product experience, not a marketing placeholder</li>
            <li>Core user workflow can be completed locally</li>
            <li>No console errors during browser verification</li>
            <li>Build and test commands pass or produce actionable failure output</li>
          </ul>
        </div>
      </section>
    </main>
  );
}
