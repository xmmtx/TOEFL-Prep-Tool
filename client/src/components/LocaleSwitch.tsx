import { useLocale, type UiLocale } from "../lib/locale";
import { cx } from "../ui/cx";

const LOCALES: Array<{ value: UiLocale; label: string }> = [
  { value: "en", label: "EN" },
  { value: "zh-Hans", label: "简" },
  { value: "zh-Hant", label: "繁" },
];

export default function LocaleSwitch() {
  const { locale, setLocale } = useLocale();

  return (
    <div className="flex min-h-10 items-center rounded-control border border-rule-strong bg-well p-0.5" aria-label="Interface language">
      {LOCALES.map((item) => (
        <button
          key={item.value}
          type="button"
          aria-label={item.value === "en" ? "English" : item.value === "zh-Hans" ? "简体中文" : "繁體中文"}
          aria-pressed={locale === item.value}
          onClick={() => setLocale(item.value)}
          className={cx(
            "min-h-8 min-w-9 rounded-chip px-2 text-caption font-medium transition-colors duration-(--duration-quick)",
            "focus-visible:-outline-offset-2",
            locale === item.value ? "bg-ink text-on-accent" : "text-ink-soft hover:text-ink",
          )}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}
