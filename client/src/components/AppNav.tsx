import { useT } from "../lib/locale";
import { TopNav } from "../ui/TopNav";
import LocaleSwitch from "./LocaleSwitch";

// The four top-level pages, and only those. Drills, Simulations and a Full-Test Run being sat render
// no AppNav (see App.tsx's route table): a nav bar there is an invitation to leave mid-Attempt.
// The look lives in ui/TopNav.tsx; this file owns only which pages are top-level.
export default function AppNav() {
  const t = useT();
  const links = [
    { to: "/", label: t("practice"), end: true },
    { to: "/progress", label: t("progress"), end: false },
    { to: "/sets", label: t("sets"), end: false },
    { to: "/drill-lab", label: t("drillLab"), end: false },
  ];

  return <TopNav brand="TOEFL Prep Tool" links={links} actions={<LocaleSwitch />} />;
}
