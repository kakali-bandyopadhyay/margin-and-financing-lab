import { useCallback, useEffect, useState } from "react";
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

  if (loadError instanceof DataLoadError) {
    const location = loadError.path || "load";
    return (
      <main className="app-shell">
        <section className="error-panel" role="alert" aria-labelledby="load-error-title">
          <h1 id="load-error-title">
            Could not load data/{loadError.file}.json – {location}: {loadError.message}
          </h1>
        </section>
      </main>
    );
  }
  if (loadError) {
    return (
      <main className="app-shell">
        <section className="error-panel" role="alert">
          <h1>Could not load application data</h1>
          <p>{loadError.message}</p>
        </section>
      </main>
    );
  }
  if (!data) return <main className="app-shell"><p role="status">Loading…</p></main>;

  const activeIndex = tabs.findIndex((tab) => tab.id === activeTab);
  return (
    <main className="app-shell">
      <header className="page-header">
        <p className="eyebrow">Synthetic research tool</p>
        <h1>Margin and Financing Lab</h1>
        <p className="subtitle">Prime-broker allocation, margin use, and financing under stated assumptions.</p>
      </header>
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
    </main>
  );
}
