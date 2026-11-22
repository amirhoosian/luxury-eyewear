import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import ProductImages, { type GalleryImage } from "@/components/admin/ProductImages";

vi.mock("next/image", () => ({
  default: (props: React.ComponentProps<"img"> & { fill?: boolean; priority?: boolean; sizes?: string }) => {
    const { fill, priority, sizes } = props;
    void fill;
    void priority;
    void sizes;
    return <span role="img" aria-label={props.alt ?? ""} data-src={props.src} />;
  },
}));

vi.mock("@/services/admin", () => ({
  uploadImage: vi.fn(),
}));

import { uploadImage } from "@/services/admin";

const mockUpload = vi.mocked(uploadImage);

afterEach(cleanup);

const imageA: GalleryImage = { image: "11", src: "https://cdn.test/a.jpg", alt_text_fa: "alt-a", alt_text_en: null };
const imageB: GalleryImage = { image: "12", src: "https://cdn.test/b.jpg", alt_text_fa: "alt-b", alt_text_en: null };

function fileInput(container: HTMLElement): HTMLInputElement {
  const input = container.querySelector('input[type="file"]');
  if (!(input instanceof HTMLInputElement)) throw new Error("file input not found");
  return input;
}

describe("ProductImages", () => {
  it("keeps the existing gallery and shows an error when an upload fails", async () => {
    mockUpload.mockRejectedValue(new Error("آپلود تصویر ناموفق بود."));
    const onChange = vi.fn();
    const onRemove = vi.fn();
    const { container } = render(
      <ProductImages images={[imageA]} onChange={onChange} canUpload onRemove={onRemove} />,
    );

    const file = new File(["x"], "photo.png", { type: "image/png" });
    fireEvent.change(fileInput(container), { target: { files: [file] } });

    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("آپلود تصویر ناموفق بود."));
    expect(onChange).not.toHaveBeenCalled();
    expect(onRemove).not.toHaveBeenCalled();
    expect(screen.getByText("تصویر اصلی")).toBeInTheDocument();
    expect(screen.getAllByRole("img", { name: "alt-a" })).toHaveLength(1);
  });

  it("appends a successfully uploaded image to the existing gallery", async () => {
    mockUpload.mockResolvedValue({ fileId: "13", url: "/api/assets/13" });
    const onChange = vi.fn();
    const { container } = render(
      <ProductImages images={[imageA]} onChange={onChange} canUpload />,
    );

    const file = new File(["x"], "photo.png", { type: "image/png" });
    fireEvent.change(fileInput(container), { target: { files: [file] } });

    await waitFor(() =>
      expect(onChange).toHaveBeenCalledWith([
        imageA,
        { image: "13", src: "/api/assets/13", alt_text_fa: null, alt_text_en: null },
      ]),
    );
  });

  it("reports the explicitly removed image and keeps the rest", () => {
    const onChange = vi.fn();
    const onRemove = vi.fn();
    render(
      <ProductImages images={[imageA, imageB]} onChange={onChange} canUpload={false} onRemove={onRemove} />,
    );

    fireEvent.click(screen.getAllByRole("button", { name: "حذف تصویر" })[0]);

    expect(onRemove).toHaveBeenCalledWith(imageA);
    expect(onChange).toHaveBeenCalledWith([imageB]);
  });

  it("persists reordering by emitting the new order", () => {
    const onChange = vi.fn();
    render(
      <ProductImages images={[imageA, imageB]} onChange={onChange} canUpload={false} />,
    );

    // Move the second image up.
    fireEvent.click(screen.getAllByRole("button", { name: "بالا" })[1]);

    expect(onChange).toHaveBeenCalledWith([imageB, imageA]);
  });
});