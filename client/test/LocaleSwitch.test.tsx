import { afterEach, describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import AppNav from "../src/components/AppNav";
import { LocaleProvider } from "../src/lib/locale";

afterEach(() => window.localStorage.clear());

function mountNav() {
  const router = createMemoryRouter([
    {
      path: "*",
      element: (
        <LocaleProvider>
          <AppNav />
        </LocaleProvider>
      ),
    },
  ], { initialEntries: ["/"] });
  render(<RouterProvider router={router} />);
}

describe("interface locale", () => {
  it("switches planning navigation to Simplified Chinese", async () => {
    window.localStorage.setItem("toefl-prep-ui-locale", "en");
    mountNav();

    await userEvent.click(screen.getByRole("button", { name: "简体中文" }));

    expect(screen.getByRole("link", { name: "练习" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "进度" })).toBeInTheDocument();
    expect(window.localStorage.getItem("toefl-prep-ui-locale")).toBe("zh-Hans");
  });

  it("switches planning navigation to Traditional Chinese", async () => {
    window.localStorage.setItem("toefl-prep-ui-locale", "en");
    mountNav();

    await userEvent.click(screen.getByRole("button", { name: "繁體中文" }));

    expect(screen.getByRole("link", { name: "練習" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "進度" })).toBeInTheDocument();
    expect(window.localStorage.getItem("toefl-prep-ui-locale")).toBe("zh-Hant");
  });
});
