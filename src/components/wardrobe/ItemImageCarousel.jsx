import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

export default function ItemImageCarousel({ item }) {
  const photos = (() => {
    const ordered = [];

    for (const photoType of ["product", "wearing"]) {
      const matchingPhotos = (item.photos ?? [])
        .filter((photo) => photo.photo_type === photoType)
        .sort((a, b) => (b.is_primary ? 1 : 0) - (a.is_primary ? 1 : 0));

      for (const photo of matchingPhotos) {
        const url = photo.publicUrl || "";
        if (url && !ordered.some((entry) => entry.url === url)) {
          ordered.push({ url, photoType });
        }
      }
    }

    if (!ordered.length) {
      const fallback = [
        ["product", item.image],
        ["wearing", item.wearingImage],
      ];
      for (const [photoType, url] of fallback) {
        if (url && !ordered.some((entry) => entry.url === url)) {
          ordered.push({ url, photoType });
        }
      }
    }

    return ordered;
  })();

  const [currentIndex, setCurrentIndex] = useState(0);
  const safeIndex = Math.min(currentIndex, Math.max(photos.length - 1, 0));
  const dragStartX = useRef(null);

  function showPrevious() {
    if (photos.length < 2) return;
    setCurrentIndex((previous) =>
      previous <= 0 ? photos.length - 1 : previous - 1
    );
  }

  function showNext() {
    if (photos.length < 2) return;
    setCurrentIndex((previous) => (previous + 1) % photos.length);
  }

  function handlePointerDown(event) {
    if (photos.length < 2) return;
    dragStartX.current = event.clientX;
    event.currentTarget.setPointerCapture?.(event.pointerId);
  }

  function handlePointerUp(event) {
    if (dragStartX.current === null) return;

    const distance = event.clientX - dragStartX.current;
    dragStartX.current = null;
    if (Math.abs(distance) < 45) return;

    if (distance > 0) showPrevious();
    else showNext();
  }

  function handlePointerCancel() {
    dragStartX.current = null;
  }

  if (!photos.length) {
    return <div className="image-placeholder">No Image</div>;
  }

  const currentPhoto = photos[safeIndex];

  return (
    <div
      className="item-image-carousel"
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerCancel}
    >
      <img
        className="item-carousel-image"
        src={currentPhoto.url}
        alt={
          currentPhoto.photoType === "wearing"
            ? `${item.name} wearing photo`
            : `${item.name} product photo`
        }
        draggable="false"
      />

      {photos.length > 1 && (
        <>
          <button
            type="button"
            className="carousel-arrow carousel-arrow-left"
            onClick={showPrevious}
            aria-label="Previous photo"
          >
            <ChevronLeft size={18} />
          </button>
          <button
            type="button"
            className="carousel-arrow carousel-arrow-right"
            onClick={showNext}
            aria-label="Next photo"
          >
            <ChevronRight size={18} />
          </button>

          <div className="carousel-indicators" aria-label="Photo indicators">
            {photos.map((photo, index) => (
              <button
                type="button"
                key={`${photo.photoType}-${photo.url}`}
                className={index === safeIndex ? "active" : ""}
                onClick={() => setCurrentIndex(index)}
                aria-label={`Show ${photo.photoType} photo`}
                aria-current={index === safeIndex ? "true" : undefined}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
