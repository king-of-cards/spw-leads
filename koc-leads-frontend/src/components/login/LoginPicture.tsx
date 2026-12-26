import { useEffect, useState } from "react";
import { REVIEWS } from "../../data/reviews";
import { Icon } from "../Icon";

const SECONDS = 7; // how long each review stays

function Stars({ count }: { count: number }) {
  return (
    <span
      role="img"
      aria-label={`${count} out of 5 stars`}
      className="flex gap-0.5"
    >
      {[1, 2, 3, 4, 5].map((star) => (
        <svg
          key={star}
          width="18"
          height="18"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path
            d="M12 2.5l2.9 6.2 6.8.8-5 4.6 1.3 6.7L12 17.5l-6 3.3 1.3-6.7-5-4.6 6.8-.8z"
            fill={star <= count ? "#ffc233" : "rgb(255 255 255 / 0.3)"}
          />
        </svg>
      ))}
    </span>
  );
}

/** The shop photo is public/login_image.jpg (or .png). The glass review card sits on top of it. */
export function LoginPicture() {
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);
  const review = REVIEWS[current];
  const many = REVIEWS.length > 1;
  const move = (step: number) =>
    setCurrent((now) => (now + step + REVIEWS.length) % REVIEWS.length);

  // Go to the next review by itself, but wait while the mouse is on the card
  useEffect(() => {
    const lessMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (!many || paused || lessMotion) return;
    const timer = setTimeout(
      () => setCurrent((current + 1) % REVIEWS.length),
      SECONDS * 1000,
    );
    return () => clearTimeout(timer);
  }, [current, many, paused]);

  const arrow =
    "grid size-11 place-items-center rounded-full hover:bg-white/20 focus-visible:outline-white";

  return (
    <aside
      className="relative hidden min-h-150 overflow-hidden rounded-2xl bg-[#4a3428] bg-cover lg:block"
      style={{
        backgroundImage: "url(/login_image.jpg), url(/login_image.png)",
        backgroundPosition: "79% center", // 0% shows the left of the photo, 100% the right
      }}
    >
      {review && (
        <figure
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onFocus={() => setPaused(true)}
          onBlur={() => setPaused(false)}
          className="glass absolute inset-x-4.5 bottom-4.5 rounded-2xl p-4.5 text-white"
        >
          <figcaption className="flex items-center gap-3">
            {review.photo ? (
              <img
                src={review.photo}
                alt=""
                className="size-12 shrink-0 rounded-full object-cover"
              />
            ) : (
              <span
                aria-hidden="true"
                className="grid size-12 shrink-0 place-items-center rounded-full bg-white/90 text-xl font-semibold text-brand"
              >
                {review.name.charAt(0)}
              </span>
            )}
            <span className="min-w-0 flex-1">
              <span className="block truncate text-lg leading-tight font-semibold">
                {review.name}
              </span>
              <span className="text-[13px]">{review.detail}</span>
            </span>
            <Stars count={review.stars} />
          </figcaption>

          <blockquote className="mt-4 line-clamp-5 text-base leading-normal">
            {review.text}
          </blockquote>

          {many && (
            <div className="mt-2 flex items-center justify-between">
              <span className="text-[13px]">
                {current + 1} of {REVIEWS.length}
              </span>
              <span className="flex">
                <button
                  type="button"
                  aria-label="Previous review"
                  onClick={() => move(-1)}
                  className={arrow}
                >
                  <Icon name="left" />
                </button>
                <button
                  type="button"
                  aria-label="Next review"
                  onClick={() => move(1)}
                  className={arrow}
                >
                  <Icon name="right" />
                </button>
              </span>
            </div>
          )}
        </figure>
      )}
    </aside>
  );
}
