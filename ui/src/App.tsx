import { useCallback, useEffect, useState, type ReactNode } from "react";
import { DataLoadError, loadData, type AppData } from "./data/loadData";
import CalibrationView from "./views/CalibrationView";
import ConstraintsView from "./views/ConstraintsView";
import OverviewView from "./views/OverviewView";
import PmsView from "./views/PmsView";
import ScenariosView from "./views/ScenariosView";

const tabs = [
  { id: "overview", label: "Overview" },
  { id: "constraints", label: "Constraints" },
  { id: "pms", label: "PMs" },
  { id: "scenarios", label: "Scenarios" },
  { id: "calibration", label: "Calibration" },
] as const;

type TabId = (typeof tabs)[number]["id"];

export function HeroHeader() {
  return (
    <header className="cs-hero">
      <div className="cs-hero-inner">
        <nav><a href="/?track=quant">← Portfolio</a></nav>
        <span className="cs-pill">Console · replayed results · synthetic book · public-market calibration</span>
        <h1>Which limits bind, who carries the margin, and what changes under stress?</h1>
        <p className="cs-lede">Replays the committed seed-42 run, stress test and calibration – every figure is read from exported result files; nothing is re-run in the browser.</p>
        <div className="cs-chips"><span>Constraint duals</span><span>PM attribution</span><span>Stress scenarios</span><span>Calibration backtest</span><span>React + TypeScript</span></div>
        <p className="cs-actions">
          <a className="cs-btn primary" href="/case-studies/margin-and-financing-lab.html">Read the case study</a>
          <a className="cs-btn" href="https://github.com/kakali-bandyopadhyay/margin-and-financing-lab/blob/main/docs/MODEL_DOC.md">Model document</a>
          <a className="cs-btn" href="https://github.com/kakali-bandyopadhyay/margin-and-financing-lab/blob/main/RESULTS.md">Results</a>
          <a className="cs-btn" href="https://github.com/kakali-bandyopadhyay/margin-and-financing-lab">Code</a>
        </p>
      </div>
    </header>
  );
}

function currentTab(): TabId {
  const requested = window.location.hash.slice(1);
  return tabs.some((tab) => tab.id === requested) ? requested as TabId : "overview";
}

export function Footer({ data }: { data: Pick<AppData, "run_meta" | "manifest"> }) {
  const exportDate = data.manifest.exported_at_utc.slice(0, 10);
  return (
    <footer className="site-footer">
      <p>Synthetic book and broker terms · public market series used only to calibrate rate levels · replayed from committed outputs · not validated</p>
      <p className="footer-links">
        <a href="https://github.com/kakali-bandyopadhyay/margin-and-financing-lab/blob/main/RESULTS.md">Results</a>
        <a href="https://github.com/kakali-bandyopadhyay/margin-and-financing-lab/blob/main/docs/MODEL_DOC.md">
          Model documentation
        </a>
        <a href="/case-studies/margin-and-financing-lab.html">Case study</a>
      </p>
      <p>Run produced at {data.run_meta.git_head}</p>
      <p>Exported at {data.manifest.export_git_head}, {exportDate}</p>
    </footer>
  );
}

function ActiveView({ tab, data }: { tab: TabId; data: AppData }) {
  switch (tab) {
    case "overview": return <OverviewView data={data} />;
    case "constraints": return <ConstraintsView data={data} />;
    case "pms": return <PmsView data={data} />;
    case "scenarios": return <ScenariosView data={data} />;
    case "calibration": return <CalibrationView data={data} />;
  }
}

export default function App() {
  const [data, setData] = useState<AppData | null>(null);
  const [loadError, setLoadError] = useState<Error | null>(null);
  const [activeTab, setActiveTab] = useState<TabId>(currentTab);

  useEffect(() => {
    let isMounted = true;
    void loadData().then(
      (loaded) => {
        if (isMounted) setData(loaded);
      },
      (error: unknown) => {
        if (isMounted) {
          setLoadError(error instanceof Error ? error : new Error(String(error)));
        }
      },
    );
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    const updateFromHash = () => setActiveTab(currentTab());
    window.addEventListener("hashchange", updateFromHash);
    return () => window.removeEventListener("hashchange", updateFromHash);
  }, []);

  const navigate = useCallback((tab: TabId) => {
    window.location.hash = tab;
    setActiveTab(tab);
  }, []);

  const appShell = (content: ReactNode) => (
    <>
      <HeroHeader />
      {content}
    </>
  );

  if (loadError instanceof DataLoadError) {
    const location = loadError.path || "load";
    return appShell(
      <main className="app-shell">
        <section className="error-panel" role="alert" aria-labelledby="load-error-title">
          <h1 id="load-error-title">
            Could not load data/{loadError.file}.json – {location}: {loadError.message}
          </h1>
        </section>
      </main>,
    );
  }
  if (loadError) {
    return appShell(
      <main className="app-shell">
        <section className="error-panel" role="alert">
          <h1>Could not load application data</h1>
          <p>{loadError.message}</p>
        </section>
      </main>,
    );
  }
  if (!data) return appShell(<main className="app-shell"><p role="status">Loading…</p></main>);

  const activeIndex = tabs.findIndex((tab) => tab.id === activeTab);
  return appShell(
    <main className="app-shell">
      <div className="tab-strip" role="tablist" aria-label="Dashboard sections">
        {tabs.map((tab, index) => (
          <button
            key={tab.id}
            id={`tab-${tab.id}`}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            aria-controls="active-panel"
            tabIndex={activeTab === tab.id ? 0 : -1}
            onClick={() => navigate(tab.id)}
            onKeyDown={(event) => {
              let nextIndex: number | undefined;
              if (event.key === "ArrowRight") nextIndex = (index + 1) % tabs.length;
              if (event.key === "ArrowLeft") nextIndex = (index - 1 + tabs.length) % tabs.length;
              if (event.key === "Home") nextIndex = 0;
              if (event.key === "End") nextIndex = tabs.length - 1;
              if (nextIndex !== undefined) {
                event.preventDefault();
                const next = tabs[nextIndex];
                if (next) {
                  navigate(next.id);
                  document.getElementById(`tab-${next.id}`)?.focus();
                }
              }
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <section
        id="active-panel"
        className="content-panel"
        role="tabpanel"
        aria-labelledby={`tab-${tabs[activeIndex]?.id ?? "overview"}`}
        tabIndex={0}
      >
        <ActiveView tab={activeTab} data={data} />
      </section>
      <Footer data={data} />
    </main>,
  );
}
