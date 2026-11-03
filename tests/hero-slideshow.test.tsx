import type React from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import HeroSlideshow from "@/components/HeroSlideshow";

vi.mock("next/image", () => ({
  default: (props: React.ComponentProps<"img"> & { fill?: boolean; priority?: boolean; sizes?: string }) => {
    const { fill: fillProp, priority: priorityProp, sizes: sizesProp, ...imageProps } = props;
    void fillProp;
    void priorityProp;
    void sizesProp;
    return <span role="img" aria-label={props.alt ?? ""} data-image-src={imageProps.src} />;
  },
}));

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: React.ComponentProps<"a">) => <a href={href} {...props}>{children}</a>,
}));

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("HeroSlideshow", () => {
  it("links the active product slide to the matching detail page", () => {
    render(<HeroSlideshow />);

    expect(screen.getAllByRole("link", { name: /سهند مشکی/ })[0]).toHaveAttribute("href", "/product/sahand-black");
    fireEvent.click(screen.getByRole("button", { name: "نمایش باران شفاف" }));
    expect(screen.getAllByRole("link", { name: /باران شفاف/ })[0]).toHaveAttribute("href", "/product/baran-clear");
  });

  it("supports previous and next controls without changing the URL", () => {
    render(<HeroSlideshow />);

    fireEvent.click(screen.getByRole("button", { name: "اسلاید بعدی" }));
    expect(screen.getAllByRole("link", { name: /باران شفاف/ })[0]).toHaveAttribute("href", "/product/baran-clear");
    fireEvent.click(screen.getByRole("button", { name: "اسلاید قبلی" }));
    expect(screen.getAllByRole("link", { name: /سهند مشکی/ })[0]).toHaveAttribute("href", "/product/sahand-black");
  });

  it("pauses autoplay while the hero is hovered and resumes after leaving", () => {
    vi.useFakeTimers();
    render(<HeroSlideshow />);
    const hero = screen.getByRole("region", { name: "نمایش محصولات منتخب ناوا" });

    fireEvent.mouseEnter(hero);
    act(() => vi.advanceTimersByTime(7000));
    expect(screen.getByRole("link", { name: /سهند مشکی/ })).toBeInTheDocument();

    fireEvent.mouseLeave(hero);
    act(() => vi.advanceTimersByTime(6500));
    expect(screen.getByRole("link", { name: /باران شفاف/ })).toBeInTheDocument();
  });
});
