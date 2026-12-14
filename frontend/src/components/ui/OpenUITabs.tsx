import React, { useState } from 'react';
import ComponentFactory from '../renderer/ComponentFactory';
import { TabEntry } from '../renderer/DSLParser';

export type OpenUITabsProps = {
  tabs: TabEntry[];
  data: Record<string, any>[];
};

const OpenUITabs: React.FC<OpenUITabsProps> = ({ tabs, data }) => {
  const [activeIndex, setActiveIndex] = useState(0);

  if (tabs.length === 0) {
    return null;
  }

  const activeTab = tabs[activeIndex];

  return (
    <div className="grid gap-5">
      <div role="tablist" className="inline-flex w-fit max-w-full flex-wrap gap-1 rounded-xl bg-brand-soft p-1">
        {tabs.map((tab, index) => (
          <button
            key={index}
            role="tab"
            aria-selected={index === activeIndex}
            className={`rounded-lg px-4 py-1.5 text-sm font-medium transition ${
              index === activeIndex ? 'bg-surface text-ink' : 'text-muted hover:text-ink'
            }`}
            onClick={() => setActiveIndex(index)}
          >
            {tab.name ?? `Tab ${index + 1}`}
          </button>
        ))}
      </div>
      <div role="tabpanel">{activeTab?.content ? <ComponentFactory node={activeTab.content} result={data} /> : null}</div>
    </div>
  );
};

export default OpenUITabs;
