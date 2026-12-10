import DashboardShell from "./DashboardShell";

export const instant = false;

export default function DashboardLayout({ children }) {
  return <DashboardShell>{children}</DashboardShell>;
}
