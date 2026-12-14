import React from 'react';

const DashboardCard: React.FC<React.PropsWithChildren> = ({ children }) => {
  return <div className="rounded-2xl border border-line bg-surface p-6">{children}</div>;
};

export default DashboardCard;
