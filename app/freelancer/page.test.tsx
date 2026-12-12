import { describe, expect, it, vi } from "vitest";

const { redirectMock } = vi.hoisted(() => ({
  redirectMock: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  redirect: redirectMock,
}));

import FreelancerPage from "./page";

describe("FreelancerPage", () => {
  it("opens the authenticated workspace", () => {
    FreelancerPage();

    expect(redirectMock).toHaveBeenCalledWith(
      "/workspace",
    );
  });
});
