import { describe, expect, it, vi } from "vitest";

const { redirectMock } = vi.hoisted(() => ({
  redirectMock: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  redirect: redirectMock,
}));

import FreelancerPage from "./page";

describe("FreelancerPage", () => {
  it("returns to the original in-page Freelancer notice", () => {
    FreelancerPage();

    expect(redirectMock).toHaveBeenCalledWith(
      "/choose?freelancer=launching-soon",
    );
  });
});
