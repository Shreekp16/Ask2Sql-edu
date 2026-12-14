import React from 'react';
import DashboardCard from '../ui/DashboardCard';
import KPI from '../ui/KPI';
import OpenUITable from '../ui/OpenUITable';
import OpenUITabs from '../ui/OpenUITabs';
import BarChartRenderer from '../charts/BarChartRenderer';
import HorizontalBarChartRenderer from '../charts/HorizontalBarChartRenderer';
import PieChartRenderer from '../charts/PieChartRenderer';
import LineChartRenderer from '../charts/LineChartRenderer';
import {
  BarChartNode,
  ColumnDefinition,
  DSLNode,
  DSLNodeChildren,
  HorizontalBarChartNode,
  LineChartNode,
  PieChartNode,
  TabEntry
} from './DSLParser';

import { isDSLNode, isKpiCard, isWide } from './layout';

export type ComponentFactoryProps = {
  node: DSLNode;
  result?: Record<string, any>[];
};

const isColumnDefinition = (node: DSLNode | ColumnDefinition | TabEntry): node is ColumnDefinition =>
  typeof node === 'object' && 'type' in node && node.type === 'Column';

const isTabEntry = (node: DSLNode | ColumnDefinition | TabEntry): node is TabEntry =>
  typeof node === 'object' && 'content' in node && 'name' in node;

const isTextContentNode = (node: DSLNode): node is Extract<DSLNode, { type: 'TextContent' }> =>
  node.type === 'TextContent';

const isCardHeaderNode = (node: DSLNode): node is Extract<DSLNode, { type: 'CardHeader' }> =>
  node.type === 'CardHeader';

const isTagNode = (node: DSLNode): node is Extract<DSLNode, { type: 'Tag' }> =>
  node.type === 'Tag';

const isKPINode = (node: DSLNode): node is Extract<DSLNode, { type: 'KPI' }> =>
  node.type === 'KPI';

const isChartNode = (node: DSLNode): node is BarChartNode | LineChartNode | HorizontalBarChartNode | PieChartNode =>
  node.type === 'BarChart' || node.type === 'LineChart' || node.type === 'HorizontalBarChart' || node.type === 'PieChart';

const renderChildren = (children: DSLNode[] = [], result?: Record<string, any>[]) =>
  children.map((child, index) => (
    <ComponentFactory key={`${child.type}-${index}`} node={child} result={result} />
  ));

const ComponentFactory: React.FC<ComponentFactoryProps> = ({ node, result }) => {
  switch (node.type) {
    case 'Stack': {
      const children = (node.children ?? []).filter(isDSLNode);
      const kpis = children.filter(isKpiCard);
      const others = children.filter((child) => !isKpiCard(child));
      const narrow = others.filter((child) => !isWide(child));
      // an odd chart out would leave a hole in the grid, so let it span the row
      const lastNarrow = narrow.length % 2 === 1 ? narrow[narrow.length - 1] : null;
      return (
        <div className="grid gap-5">
          {kpis.length > 0 && (
            <div className="grid gap-5 sm:grid-cols-2 min-[900px]:grid-cols-4">
              {kpis.map((child, index) => (
                <ComponentFactory key={`kpi-${index}`} node={child} result={result} />
              ))}
            </div>
          )}
          {others.length > 0 && (
            <div className="grid gap-5 min-[900px]:grid-cols-2">
              {others.map((child, index) => (
                <div key={`${child.type}-${index}`} className={isWide(child) || child === lastNarrow ? 'min-[900px]:col-span-2' : ''}>
                  <ComponentFactory node={child} result={result} />
                </div>
              ))}
            </div>
          )}
        </div>
      );
    }
    case 'Card': {
      if (isKpiCard(node)) {
        const [title, value, tag] = (node.children ?? []).filter(isDSLNode);
        return (
          <DashboardCard>
            <KPI
              title={isTextContentNode(title) ? title.props.text : ''}
              value={isTextContentNode(value) ? value.props.text : ''}
              subtitle={isTagNode(tag) ? tag.props.text : undefined}
            />
          </DashboardCard>
        );
      }
      return <DashboardCard>{renderChildren((node.children ?? []).filter(isDSLNode), result)}</DashboardCard>;
    }
    case 'CardHeader':
      return (
        <div className="mb-4">
          <p className="font-display text-lg font-semibold text-ink">{isCardHeaderNode(node) ? node.props.title : ''}</p>
          {isCardHeaderNode(node) && node.props.subtitle && <p className="text-sm text-muted">{node.props.subtitle}</p>}
        </div>
      );
    case 'TextContent':
      return <p className="text-sm text-muted">{isTextContentNode(node) ? node.props.text : ''}</p>;
    case 'Tag':
      return <span className="mt-3 inline-block rounded-md bg-brand-soft px-2 py-0.5 text-xs font-medium text-brand">{isTagNode(node) ? node.props.text : ''}</span>;
    case 'KPI':
      return isKPINode(node) ? <KPI title={String(node.props.title)} value={node.props.value} subtitle={String(node.props.subtitle ?? '')} /> : null;
    case 'Table':
      return <OpenUITable columns={(node.children ?? []).filter(isColumnDefinition)} data={result ?? []} />;
    case 'Tabs':
      return <OpenUITabs tabs={(node.children ?? []).filter(isTabEntry)} data={result ?? []} />;
    case 'BarChart':
      return isChartNode(node) ? <BarChartRenderer labels={node.props.labels} series={node.props.series} /> : null;
    case 'HorizontalBarChart':
      return isChartNode(node) ? <HorizontalBarChartRenderer labels={node.props.labels} series={node.props.series} /> : null;
    case 'PieChart':
      return isChartNode(node) && 'values' in node.props ? <PieChartRenderer labels={node.props.labels} values={node.props.values as number[]} variant={String(node.props.variant ?? 'default')} /> : null;
    case 'LineChart':
      return isChartNode(node) ? <LineChartRenderer labels={node.props.labels} series={node.props.series} /> : null;
    default:
      return <div className="rounded-xl border border-line bg-surface p-4 text-sm text-ink">
        Unsupported component: {node.type}
      </div>;
  }
};

export default ComponentFactory;
